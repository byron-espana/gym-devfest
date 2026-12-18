import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthUser } from '../auth/auth.types.js';
import { type PlanInput, planSchema, planStatusSchema } from './plans.schemas.js';
import { PlansService } from './plans.service.js';

const listQuerySchema = z.object({ active: z.enum(['true', 'false']).optional() });

/** Todos ven los planes; solo el dueño los crea, cambia o desactiva. */
@Controller('plans')
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: listQuerySchema }) query: { active?: string }) {
    return this.plans.list(user.businessId, { activeOnly: query.active === 'true' });
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.plans.get(user.businessId, id);
  }

  @Roles('OWNER')
  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: planSchema }) input: PlanInput) {
    return this.plans.create(user.businessId, input);
  }

  @Roles('OWNER')
  @Put(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: planSchema }) input: PlanInput,
  ) {
    return this.plans.update(user.businessId, id, input);
  }

  @Roles('OWNER')
  @Patch(':id/status')
  setStatus(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: planStatusSchema }) { active }: { active: boolean },
  ) {
    return this.plans.setActive(user.businessId, id, active);
  }
}
