import { Body, Controller, Get, HttpException, Param, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { GetUserFromRequest } from '@gitroom/nestjs-libraries/user/user.from.request';
import { MembersService } from '@gitroom/nestjs-libraries/database/prisma/members/members.service';

// Who may use this server. Only its owner sees and changes it.
@ApiTags('Members')
@Controller('/members')
export class MembersController {
  constructor(private _membersService: MembersService) {}

  private async onlyOwner(user: User) {
    if (!(await this._membersService.isOwner(user.id))) {
      throw new HttpException('Only the owner can do this', 400);
    }
  }

  @Get('/')
  async getMembers(@GetUserFromRequest() user: User) {
    await this.onlyOwner(user);
    return this._membersService.getMembers();
  }

  @Put('/mode')
  async setMode(@GetUserFromRequest() user: User, @Body('mode') mode: string) {
    await this.onlyOwner(user);
    await this._membersService.setMode(mode);
    return { mode };
  }

  @Put('/:id/access')
  async setAccess(
    @GetUserFromRequest() user: User,
    @Param('id') id: string,
    @Body('access') access: string
  ) {
    await this.onlyOwner(user);
    await this._membersService.setAccess(id, access);
    return { access };
  }
}
