import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';

@Injectable()
export class MembersRepository {
  constructor(
    private _user: PrismaRepository<'user'>,
    private _setting: PrismaRepository<'appSetting'>,
    private _userOrg: PrismaRepository<'userOrganization'>
  ) {}

  async getSetting(key: string) {
    return (
      await this._setting.model.appSetting.findUnique({ where: { key } })
    )?.value;
  }

  setSetting(key: string, value: string) {
    return this._setting.model.appSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
  }

  countUsers() {
    return this._user.model.user.count();
  }

  firstUser() {
    return this._user.model.user.findFirst({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
  }

  getMembers() {
    return this._user.model.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        name: true,
        providerName: true,
        createdAt: true,
        lastOnline: true,
        access: true,
        organizations: {
          where: { role: Role.SUPERADMIN },
          select: {
            organization: {
              select: {
                name: true,
                _count: {
                  select: { Integration: { where: { deletedAt: null } } },
                },
              },
            },
          },
        },
      },
    });
  }

  setAccess(id: string, access: string) {
    return this._user.model.user.updateMany({
      where: { id, deletedAt: null },
      data: { access },
    });
  }

  blockedOwners(orgId: string) {
    return this._userOrg.model.userOrganization.count({
      where: {
        organizationId: orgId,
        role: Role.SUPERADMIN,
        user: { access: { not: 'approved' } },
      },
    });
  }
}
