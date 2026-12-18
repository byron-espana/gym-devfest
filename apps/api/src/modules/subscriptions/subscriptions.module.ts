import { Module } from '@nestjs/common';
import { SubscriptionsService } from './application/subscriptions.service.js';
import { SubscriptionsController } from './http/subscriptions.controller.js';
import { SubscriptionsRepository } from './infrastructure/subscriptions.repository.js';

@Module({
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService, SubscriptionsRepository],
  exports: [SubscriptionsService],
})
export class SubscriptionsModule {}
