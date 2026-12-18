import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators.js';
import type { AuthUser } from '../auth/auth.types.js';
import {
  type ListMembersQuery,
  listMembersSchema,
  type MemberInput,
  memberSchema,
} from './members.schemas.js';
import { MembersService } from './members.service.js';

/** Dueño y recepción gestionan socios. El negocio siempre sale de la sesión. */
@Controller('members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: listMembersSchema }) query: ListMembersQuery) {
    return this.members.list(user.businessId, query);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.members.get(user.businessId, id);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: memberSchema }) input: MemberInput) {
    return this.members.create(user.businessId, input);
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: memberSchema }) input: MemberInput,
  ) {
    return this.members.update(user.businessId, id, input);
  }
}
