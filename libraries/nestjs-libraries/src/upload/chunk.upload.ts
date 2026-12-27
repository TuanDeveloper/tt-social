import { BadRequestException } from '@nestjs/common';
import { Request } from 'express';
import { createReadStream, createWriteStream } from 'fs';
import { mkdir, readdir, rm, stat, truncate } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { Readable } from 'stream';
import { pipeline } from 'stream/promises';
import { UploadFactory } from './upload.factory';
import {
  getMaxSize,
  maxSizeStream,
  uploadStreamToStorage,
} from './custom.upload.validation';

// Cloudflare refuses requests over 100 MB, so the web app sends big files in
// parts. They are put together here, then stored like any other upload.
const PART_SIZE = 60 * 1024 * 1024;
const LEFT_BEHIND = 24 * 60 * 60 * 1000;
const directory = join(tmpdir(), 'tt-social-parts');
const uploading = new Set<string>();

const sizeOf = (file: string) =>
  stat(file).then(
    (p) => p.size,
    () => 0
  );

// parts of uploads that were never finished
const removeLeftBehind = async () => {
  for (const name of await readdir(directory)) {
    const file = join(directory, name);
    const info = await stat(file).catch((): null => null);
    if (info && Date.now() - info.mtimeMs > LEFT_BEHIND) {
      await rm(file, { force: true });
    }
  }
};

// Undefined until the last part is in
export const receiveChunk = async (
  org: string,
  req: Request,
  query: { id: string; offset: string; total: string; name: string }
) => {
  const offset = Number(query.offset);
  const total = Number(query.total);
  if (
    !/^[a-z0-9-]{10,60}$/i.test(String(query.id)) ||
    !Number.isSafeInteger(offset) ||
    !Number.isSafeInteger(total) ||
    offset < 0 ||
    total <= offset
  ) {
    throw new BadRequestException('Invalid upload');
  }
  if (total > getMaxSize('video/mp4')) {
    throw new BadRequestException('File is too large.');
  }

  const file = join(directory, `${org}-${query.id}`);
  if (uploading.has(file)) {
    throw new BadRequestException('This part is already on its way');
  }
  uploading.add(file);
  try {
    await mkdir(directory, { recursive: true });
    if (!offset) {
      await removeLeftBehind();
      await rm(file, { force: true });
    } else {
      // a part that is sent again starts where it started the first time
      if ((await sizeOf(file)) < offset) {
        throw new BadRequestException('A part is missing');
      }
      await truncate(file, offset);
    }

    await pipeline(
      req,
      maxSizeStream(Math.min(PART_SIZE, total - offset)),
      createWriteStream(file, { flags: 'a' })
    );

    if ((await sizeOf(file)) < total) {
      return undefined;
    }

    try {
      const stored = await uploadStreamToStorage(
        UploadFactory.createStorage(),
        Readable.toWeb(createReadStream(file)) as any,
        total
      );
      const name =
        String(query.name || 'upload')
          .replace(/\.[^./\\]*$/, '')
          .replace(/[\\/]/g, '_')
          .slice(0, 100) || 'upload';
      return { ...stored, originalname: `${name}.${stored.ext}` };
    } finally {
      await rm(file, { force: true });
    }
  } finally {
    uploading.delete(file);
  }
};
