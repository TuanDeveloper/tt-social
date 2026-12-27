import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { SaveMediaInformationDto } from '@gitroom/nestjs-libraries/dtos/media/save.media.information.dto';

export interface PurgeableMedia {
  id: string;
  name: string;
  path: string;
  organizationId: string;
  createdAt: Date;
  deletedAt: Date | null;
}

@Injectable()
export class MediaRepository {
  constructor(
    private _media: PrismaRepository<'media'>,
    private _post: PrismaRepository<'post'>,
    private _sets: PrismaRepository<'sets'>,
    private _signatures: PrismaRepository<'signatures'>,
    private _integration: PrismaRepository<'integration'>
  ) {}

  // Files that may be old enough to remove, a page at a time
  getPurgeable(
    olderThan: Date,
    after?: string
  ): Promise<PurgeableMedia[]> {
    return this._media.model.media.findMany({
      where: {
        status: { notIn: ['purged', 'processing'] },
        OR: [{ createdAt: { lt: olderThan } }, { deletedAt: { not: null } }],
        // pictures of accounts and apps stay
        userPicture: { none: {} },
        oauthApps: { none: {} },
        agencies: { none: {} },
        ...(after ? { id: { gt: after } } : {}),
      },
      orderBy: { id: 'asc' },
      take: 200,
      select: {
        id: true,
        name: true,
        path: true,
        organizationId: true,
        createdAt: true,
        deletedAt: true,
      },
    });
  }

  // The posts with the file (file names are random, so a name is enough), and
  // if anything else still shows it
  async getMediaUse({ id, name, organizationId }: PurgeableMedia) {
    const has = [{ contains: name }, { contains: id }];
    const [posts, ...others] = await Promise.all([
      this._post.model.post.findMany({
        where: {
          organizationId,
          deletedAt: null,
          OR: [
            ...has.map((image) => ({ image })),
            { settings: { contains: name } },
            { content: { contains: name } },
          ],
        },
        select: {
          state: true,
          publishDate: true,
          publishedAt: true,
          updatedAt: true,
          intervalInDays: true,
        },
      }),
      this._sets.model.sets.count({
        where: { organizationId, OR: has.map((content) => ({ content })) },
      }),
      this._signatures.model.signatures.count({
        where: {
          organizationId,
          deletedAt: null,
          content: { contains: name },
        },
      }),
      this._integration.model.integration.count({
        where: {
          organizationId,
          deletedAt: null,
          picture: { contains: name },
        },
      }),
      // the cover of a video that is still here
      this._media.model.media.count({
        where: {
          organizationId,
          status: { not: 'purged' },
          thumbnail: { contains: name },
        },
      }),
    ]);
    return { posts, kept: others.some((p) => p > 0) };
  }

  markPurged(id: string) {
    return this._media.model.media.update({
      where: { id },
      data: { status: 'purged', deletedAt: new Date() },
      select: { id: true },
    });
  }

  countPurged(org: string, ids: string[], names: string[]) {
    return this._media.model.media.count({
      where: {
        organizationId: org,
        status: 'purged',
        OR: [{ id: { in: ids } }, { name: { in: names } }],
      },
    });
  }

  saveFile(org: string, fileName: string, filePath: string, originalName?: string) {
    return this._media.model.media.create({
      data: {
        organization: {
          connect: {
            id: org,
          },
        },
        name: fileName,
        path: filePath,
        originalName: originalName || null,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        path: true,
        thumbnail: true,
        alt: true,
        status: true,
      },
    });
  }

  startProcessing(org: string, id: string) {
    return this._media.model.media.update({
      where: { id, organizationId: org },
      data: { status: 'processing', processingError: null },
      select: { id: true, status: true },
    });
  }

  finishProcessing(
    org: string,
    id: string,
    data: { name?: string; path?: string; fileSize?: number; error?: string }
  ) {
    return this._media.model.media.update({
      where: { id, organizationId: org },
      data: {
        ...(data.name ? { name: data.name } : {}),
        ...(data.path ? { path: data.path } : {}),
        ...(data.fileSize ? { fileSize: data.fileSize } : {}),
        status: data.error ? 'failed' : 'ready',
        processingError: data.error || null,
      },
      select: { id: true, status: true },
    });
  }

  getMediaStatus(org: string, id: string) {
    return this._media.model.media.findFirst({
      where: {
        id,
        organizationId: org,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        path: true,
        thumbnail: true,
        alt: true,
        status: true,
        processingError: true,
      },
    });
  }

  getMediaByPath(org: string, path: string) {
    return this._media.model.media.findFirst({
      where: {
        organizationId: org,
        path,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        path: true,
        thumbnail: true,
        status: true,
      },
    });
  }

  getMediaById(id: string) {
    return this._media.model.media.findUnique({
      where: {
        id,
      },
    });
  }

  deleteMedia(org: string, id: string) {
    return this._media.model.media.update({
      where: {
        id,
        organizationId: org,
      },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  saveMediaInformation(org: string, data: SaveMediaInformationDto) {
    return this._media.model.media.update({
      where: {
        id: data.id,
        organizationId: org,
      },
      data: {
        alt: data.alt,
        thumbnail: data.thumbnail,
        thumbnailTimestamp: data.thumbnailTimestamp,
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        alt: true,
        thumbnail: true,
        path: true,
        thumbnailTimestamp: true,
      },
    });
  }

  async getMedia(org: string, page: number, search?: string) {
    const pageNum = (page || 1) - 1;
    const trimmedSearch = search?.trim();
    const searchFilter = trimmedSearch
      ? {
          originalName: {
            contains: trimmedSearch,
            mode: 'insensitive' as const,
          },
        }
      : {};
    const query = {
      where: {
        organization: {
          id: org,
        },
        deletedAt: null,
        status: { not: 'processing' },
        ...searchFilter,
      },
    };
    const pages = Math.ceil((await this._media.model.media.count(query)) / 18);
    const results = await this._media.model.media.findMany({
      where: {
        organizationId: org,
        deletedAt: null,
        // still being normalized: it shows up once the workflow releases it
        status: { not: 'processing' },
        ...searchFilter,
      },
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        originalName: true,
        path: true,
        thumbnail: true,
        alt: true,
        thumbnailTimestamp: true,
        createdAt: true,
      },
      skip: pageNum * 18,
      take: 18,
    });

    return {
      pages,
      results,
    };
  }
}
