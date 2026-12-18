import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../../auth/auth.decorators.js';
import type { AuthUser } from '../../auth/auth.types.js';
import { SubscriptionsService } from '../application/subscriptions.service.js';
import {
  type CreateSubscriptionInput,
  createSubscriptionSchema,
  idempotencyKeySchema,
  type ListSubscriptionsQuery,
  listSubscriptionsSchema,
  type RegisterPaymentInput,
  registerPaymentSchema,
} from './subscriptions.schemas.js';

@Controller()
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get('dashboard/summary')
  summary(@CurrentUser() user: AuthUser) {
    return this.subscriptions.summary(user.businessId, user.role);
  }

  @Get('subscriptions')
  list(
    @CurrentUser() user: AuthUser,
    @Query({ schema: listSubscriptionsSchema }) query: ListSubscriptionsQuery,
  ) {
    return this.subscriptions.list(user.businessId, query);
  }

  @Get('subscriptions/:id')
  get(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.subscriptions.get(user.businessId, id);
  }

  @Post('subscriptions')
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createSubscriptionSchema }) input: CreateSubscriptionInput,
  ) {
    return this.subscriptions.create(user.businessId, input);
  }

  @Post('subscriptions/:id/payments')
  registerPayment(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: registerPaymentSchema }) input: RegisterPaymentInput,
    @Headers('idempotency-key') rawKey: string | undefined,
  ) {
    const key = idempotencyKeySchema.safeParse(rawKey);
    if (!key.success) {
      throw new BadRequestException(key.error.issues[0]?.message);
    }
    const idempotencyKey = key.data;
    return this.subscriptions.registerPayment(user.businessId, user.userId, id, input, idempotencyKey);
  }

  /** Cancelar deja de cobrar al socio (sigue al día hasta lo pagado): solo el dueño. */
  @Roles('OWNER')
  @Post('subscriptions/:id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.subscriptions.cancel(user.businessId, id);
  }

  @Roles('OWNER')
  @Post('subscriptions/:id/resume')
  resume(@CurrentUser() user: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.subscriptions.resume(user.businessId, id);
  }
}
