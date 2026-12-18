import { Injectable } from '@nestjs/common';
import type { TenantTransaction } from '../../../database/prisma.service.js';
import type { CalendarDate } from '../domain/calendar-date.js';
import { Subscription, type PaymentPeriod } from '../domain/subscription.js';
import { toCalendarDate, toDbDate } from './dates.js';

/** Única pieza del módulo que conoce Prisma (ADR-0002). */
@Injectable()
export class SubscriptionsRepository {
  /** Lee la suscripción bloqueando la fila: dos pagos simultáneos no pueden pisarse. */
  async findForUpdate(tx: TenantTransaction, businessId: string, id: string) {
    await tx.$queryRaw`SELECT id FROM subscriptions WHERE id = ${id}::uuid FOR UPDATE`;
    const row = await tx.subscription.findFirst({ where: { id, businessId } });
    if (!row) return null;
    return Subscription.restore({
      id: row.id,
      memberId: row.memberId,
      planId: row.planId,
      status: row.status,
      priceCents: row.priceCents,
      baseCents: row.baseCents,
      vatCents: row.vatCents,
      intervalMonths: row.intervalMonths,
      nextBillingDate: row.nextBillingDate ? toCalendarDate(row.nextBillingDate) : null,
      billingDay: row.billingDay,
      canceledOn: row.canceledOn ? toCalendarDate(row.canceledOn) : null,
      endsOn: row.endsOn ? toCalendarDate(row.endsOn) : null,
    });
  }

  async insert(tx: TenantTransaction, businessId: string, subscription: Subscription) {
    const state = subscription.snapshot();
    return tx.subscription.create({
      data: {
        businessId,
        memberId: state.memberId,
        planId: state.planId,
        status: state.status,
        priceCents: state.priceCents,
        baseCents: state.baseCents,
        vatCents: state.vatCents,
        intervalMonths: state.intervalMonths,
      },
      select: { id: true },
    });
  }

  async save(tx: TenantTransaction, id: string, subscription: Subscription) {
    const state = subscription.snapshot();
    await tx.subscription.update({
      where: { id },
      data: {
        status: state.status,
        nextBillingDate: state.nextBillingDate ? toDbDate(state.nextBillingDate) : null,
        billingDay: state.billingDay,
        canceledOn: state.canceledOn ? toDbDate(state.canceledOn) : null,
        endsOn: state.endsOn ? toDbDate(state.endsOn) : null,
      },
    });
  }

  /**
   * Pasa a CANCELED en la base las suscripciones del socio cuya cancelación ya terminó.
   * Solo corre al crear otra: mientras tanto, una fila ACTIVE con ends_on vencido existe y
   * el estado real lo dan statusOn / statusWhere. Todo lo que dependa de si está
   * al día debe filtrar con esas reglas, nunca con status = 'ACTIVE' a secas.
   */
  settleEnded(tx: TenantTransaction, businessId: string, memberId: string, today: CalendarDate) {
    return tx.subscription.updateMany({
      where: { businessId, memberId, status: 'ACTIVE', endsOn: { lte: toDbDate(today) } },
      data: { status: 'CANCELED' },
    });
  }

  insertPayment(
    tx: TenantTransaction,
    data: {
      businessId: string;
      subscriptionId: string;
      period: PaymentPeriod;
      method: 'CASH' | 'TRANSFER';
      reference: string;
      idempotencyKey: string;
      requestHash: string;
      registeredById: string;
    },
  ) {
    const { period } = data;
    return tx.payment.create({
      data: {
        businessId: data.businessId,
        subscriptionId: data.subscriptionId,
        amountCents: period.amountCents,
        baseCents: period.baseCents,
        vatCents: period.vatCents,
        method: data.method,
        reference: data.reference,
        paidOn: toDbDate(period.paidOn),
        periodStart: toDbDate(period.periodStart),
        periodEnd: toDbDate(period.periodEnd),
        idempotencyKey: data.idempotencyKey,
        requestHash: data.requestHash,
        registeredById: data.registeredById,
      },
      select: { id: true },
    });
  }

  findPaymentByKey(tx: TenantTransaction, businessId: string, idempotencyKey: string) {
    return tx.payment.findUnique({
      where: { businessId_idempotencyKey: { businessId, idempotencyKey } },
      select: { id: true, subscriptionId: true, requestHash: true },
    });
  }

  async businessToday(tx: TenantTransaction, businessId: string, today: (timeZone: string) => CalendarDate) {
    const business = await tx.business.findUniqueOrThrow({
      where: { id: businessId },
      select: { timeZone: true },
    });
    return today(business.timeZone);
  }
}
