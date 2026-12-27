import { Injectable, Logger } from '@nestjs/common';
import { execFile } from 'child_process';
import { readFile, stat, unlink, writeFile } from 'fs/promises';
import { resolve, sep } from 'path';
import { promisify } from 'util';
import sharp from 'sharp';
import { hasExtension } from '@gitroom/helpers/utils/has.extension';
import { UploadFactory } from '@gitroom/nestjs-libraries/upload/upload.factory';
import {
  MediaRepository,
  PurgeableMedia,
} from '@gitroom/nestjs-libraries/database/prisma/media/media.repository';

const HOUR = 60 * 60 * 1000;
// the platforms may still read the file just after a post is out
const AFTER_PUBLISHED = 24 * HOUR;
// time to try again
const AFTER_FAILED = 7 * 24 * HOUR;
const NEVER_USED = 7 * 24 * HOUR;

const run = promisify(execFile);

// The originals live on the computer of the member, the server only holds a
// copy until every channel has it. A published post keeps a small cover for
// the calendar: next to a video as <file>.jpg, in place of a picture.
@Injectable()
export class MediaCleanupService {
  private readonly _logger = new Logger(MediaCleanupService.name);
  private storage = UploadFactory.createStorage();
  private running = false;

  constructor(private _mediaRepository: MediaRepository) {}

  async clean(now = Date.now()) {
    if (this.running) {
      return { removed: 0, bytes: 0 };
    }
    this.running = true;
    let removed = 0;
    let bytes = 0;
    try {
      let after: string | undefined;
      while (true) {
        const list = await this._mediaRepository.getPurgeable(
          new Date(now - AFTER_PUBLISHED),
          after
        );
        if (!list.length) {
          break;
        }
        after = list[list.length - 1].id;
        for (const media of list) {
          try {
            const use = await this.use(media, now);
            if (use === 'needed') {
              continue;
            }
            bytes += await this.purge(media, use === 'published');
            removed++;
          } catch (err) {
            this._logger.error(`Could not clean media ${media.id}: ${err}`);
          }
        }
      }
    } finally {
      this.running = false;
    }
    if (removed) {
      this._logger.log(
        `Removed ${removed} temporary files, ${Math.round(bytes / 1024)} KB`
      );
    }
    return { removed, bytes };
  }

  private async use(
    media: PurgeableMedia,
    now: number
  ): Promise<'needed' | 'published' | 'unused'> {
    const { posts, kept } = await this._mediaRepository.getMediaUse(media);
    if (kept) {
      return 'needed';
    }

    for (const post of posts) {
      // drafts, scheduled posts and the ones that repeat still need it
      if (
        post.state === 'DRAFT' ||
        post.state === 'QUEUE' ||
        post.intervalInDays
      ) {
        return 'needed';
      }
      const [time, wait] =
        post.state === 'ERROR'
          ? [
              Math.max(+post.publishDate, +post.updatedAt),
              AFTER_FAILED,
            ]
          : [
              Math.max(+post.publishDate, +(post.publishedAt || 0)),
              AFTER_PUBLISHED,
            ];
      if (now - time < wait) {
        return 'needed';
      }
    }

    if (posts.length) {
      return 'published';
    }
    return media.deletedAt || now - +media.createdAt >= NEVER_USED
      ? 'unused'
      : 'needed';
  }

  // the file on this computer, whatever the address of the site was when it
  // was uploaded
  private localFile(path: string) {
    const [, inner] = path.split('/uploads/');
    const base = resolve(String(process.env.UPLOAD_DIRECTORY));
    const file = resolve(base, inner || '');
    if (!inner || !file.startsWith(base + sep)) {
      throw new Error('Unsafe file path');
    }
    return file;
  }

  private async purge(media: PurgeableMedia, cover: boolean) {
    let freed = 0;
    if (process.env.STORAGE_PROVIDER !== 'local') {
      await this.storage.removeFile(media.name);
    } else {
      const file = this.localFile(media.path);
      const size = await stat(file).then(
        (p) => p.size,
        (err) => {
          if (err.code === 'ENOENT') {
            return -1;
          }
          throw err;
        }
      );
      if (size > -1) {
        freed = size;
        if (cover && !hasExtension(media.path, 'mp4')) {
          freed -= await this.shrink(file, size);
        } else {
          if (cover) {
            await this.videoCover(file);
          }
          await unlink(file);
        }
      }
    }
    await this._mediaRepository.markPurged(media.id);
    return freed;
  }

  private async videoCover(file: string) {
    try {
      await run(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-ss',
          '0.5',
          '-i',
          file,
          '-frames:v',
          '1',
          '-vf',
          'scale=480:-2',
          `${file}.jpg`,
        ],
        { timeout: 60000 }
      );
    } catch (err) {
      // the calendar shows the post without a picture
      this._logger.warn(`No cover for ${file}: ${err}`);
    }
  }

  // the new size of the picture
  private async shrink(file: string, size: number) {
    try {
      const small = await sharp(await readFile(file))
        .rotate()
        .resize({ width: 480, withoutEnlargement: true })
        .toBuffer();
      if (small.length < size) {
        await writeFile(file, small);
        return small.length;
      }
    } catch (err) {
      this._logger.warn(`Could not shrink ${file}: ${err}`);
    }
    return size;
  }
}
