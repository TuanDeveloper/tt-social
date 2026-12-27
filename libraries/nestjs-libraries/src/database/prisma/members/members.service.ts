import { HttpException, Injectable } from '@nestjs/common';
import { MembersRepository } from '@gitroom/nestjs-libraries/database/prisma/members/members.repository';

// locked: nobody can sign up, approval: a new account waits for the owner,
// open: a new account works at once
export const REGISTRATION_MODES = ['locked', 'approval', 'open'] as const;
export type RegistrationMode = (typeof REGISTRATION_MODES)[number];

// pending: waits for the owner, rejected: the owner said no,
// blocked: was in, the owner paused it
export type MemberAccess = 'approved' | 'pending' | 'rejected' | 'blocked';

@Injectable()
export class MembersService {
  constructor(private _membersRepository: MembersRepository) {}

  // nothing chosen yet is locked, a new server is never open by accident
  async getMode(): Promise<RegistrationMode> {
    const mode = await this._membersRepository.getSetting('registration');
    return REGISTRATION_MODES.find((p) => p === mode) || 'locked';
  }

  setMode(mode: string) {
    if (!REGISTRATION_MODES.some((p) => p === mode)) {
      throw new HttpException('Unknown registration mode', 400);
    }
    return this._membersRepository.setSetting('registration', mode);
  }

  // Whether an assistant (MCP) may schedule and publish by itself. Only a
  // person can turn it on, in the settings: no assistant tool reaches this.
  async canAssistantSchedule(orgId: string) {
    return (
      (await this._membersRepository.getSetting(
        `assistant-schedule:${orgId}`
      )) === 'on'
    );
  }

  setAssistantSchedule(orgId: string, enabled: boolean) {
    return this._membersRepository.setSetting(
      `assistant-schedule:${orgId}`,
      enabled ? 'on' : 'off'
    );
  }

  // the access a new account starts with, false when nobody can sign up
  async newMemberAccess(): Promise<'approved' | 'pending' | false> {
    // the first account of the server is its owner
    if (!(await this._membersRepository.countUsers())) {
      return 'approved';
    }
    const mode = await this.getMode();
    return mode === 'locked'
      ? false
      : mode === 'approval'
      ? 'pending'
      : 'approved';
  }

  // The first account. Written down once, so it never passes to a stranger
  // when that account is deleted.
  async getOwnerId() {
    const owner = await this._membersRepository.getSetting('owner');
    if (owner) {
      return owner;
    }
    const first = await this._membersRepository.firstUser();
    if (first) {
      await this._membersRepository.setSetting('owner', first.id);
    }
    return first?.id;
  }

  async isOwner(userId: string) {
    return !!userId && (await this.getOwnerId()) === userId;
  }

  async getMembers() {
    const [owner, mode, members] = await Promise.all([
      this.getOwnerId(),
      this.getMode(),
      this._membersRepository.getMembers(),
    ]);
    return {
      mode,
      members: members.map(({ organizations, ...member }) => ({
        ...member,
        owner: member.id === owner,
        company: organizations[0]?.organization.name || '',
        channels: organizations.reduce(
          (all, p) => all + p.organization._count.Integration,
          0
        ),
      })),
    };
  }

  async setAccess(id: string, access: string) {
    if (!['approved', 'rejected', 'blocked'].includes(access)) {
      throw new HttpException('Unknown access', 400);
    }
    if (await this.isOwner(id)) {
      throw new HttpException('The owner always has access', 400);
    }
    const { count } = await this._membersRepository.setAccess(id, access);
    if (!count) {
      throw new HttpException('Member not found', 404);
    }
  }

  async isOrgBlocked(orgId: string) {
    return !!(await this._membersRepository.blockedOwners(orgId));
  }
}
