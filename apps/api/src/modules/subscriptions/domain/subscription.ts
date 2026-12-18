import { addMonths, daysBetween, formatCalendarDate, type CalendarDate } from './calendar-date.js';

/** Estado guardado. PAST_DUE no se guarda: se deduce de la fecha (ver statusOn). */
export type StoredStatus = 'PENDING' | 'ACTIVE' | 'CANCELED';
export type SubscriptionStatus = StoredStatus | 'PAST_DUE';

/** Un pago anticipado se acepta desde estos días antes del próximo cobro, no antes. */
export const EARLY_PAYMENT_WINDOW_DAYS = 7;

/**
 * Estado en una fecha. Activa hasta el día anterior al próximo cobro; desde ese día,
 * vencida, o cancelada si el dueño pidió cancelar (endsOn).
 */
export function statusOn(
  status: StoredStatus,
  nextBillingDate: CalendarDate | null,
  endsOn: CalendarDate | null,
  today: CalendarDate,
): SubscriptionStatus {
  if (status === 'ACTIVE' && nextBillingDate !== null && today >= nextBillingDate) {
    return endsOn !== null ? 'CANCELED' : 'PAST_DUE';
  }
  return status;
}

/** Una regla del negocio impide la operación. La API la responde como 409. */
export class SubscriptionRuleError extends Error {}

export interface PlanSnapshot {
  id: string;
  priceCents: number;
  baseCents: number;
  vatCents: number;
  intervalMonths: number;
}

export interface SubscriptionState {
  id: string | null;
  memberId: string;
  planId: string;
  status: StoredStatus;
  priceCents: number;
  baseCents: number;
  vatCents: number;
  intervalMonths: number;
  /** Día en que vence el periodo pagado y toca cobrar de nuevo. Null mientras no hay pagos. */
  nextBillingDate: CalendarDate | null;
  /** Día del mes en que se cobra (1-31). Se fija cuando empieza un periodo nuevo. */
  billingDay: number | null;
  /** Día en que se pidió cancelar. */
  canceledOn: CalendarDate | null;
  /** Primer día sin acceso tras cancelar (exclusivo): al día hasta el día anterior, sin renovar. */
  endsOn: CalendarDate | null;
}

export interface PaymentPeriod {
  amountCents: number;
  baseCents: number;
  vatCents: number;
  paidOn: CalendarDate;
  periodStart: CalendarDate;
  periodEnd: CalendarDate;
}

/**
 * Suscripción de un socio a un plan.
 * Guarda una copia del precio: si el plan cambia de precio, la suscripción conserva el suyo.
 */
export class Subscription {
  private constructor(private state: SubscriptionState) {}

  static create({ memberId, plan }: { memberId: string; plan: PlanSnapshot }) {
    return new Subscription({
      id: null,
      memberId,
      planId: plan.id,
      status: 'PENDING',
      priceCents: plan.priceCents,
      baseCents: plan.baseCents,
      vatCents: plan.vatCents,
      intervalMonths: plan.intervalMonths,
      nextBillingDate: null,
      billingDay: null,
      canceledOn: null,
      endsOn: null,
    });
  }

  static restore(state: SubscriptionState) {
    return new Subscription({ ...state });
  }

  get status() {
    return this.state.status;
  }

  get priceCents() {
    return this.state.priceCents;
  }

  get nextBillingDate() {
    return this.state.nextBillingDate;
  }

  get canceledOn() {
    return this.state.canceledOn;
  }

  get endsOn() {
    return this.state.endsOn;
  }

  snapshot(): SubscriptionState {
    return { ...this.state };
  }

  statusOn(today: CalendarDate): SubscriptionStatus {
    return statusOn(this.state.status, this.state.nextBillingDate, this.state.endsOn, today);
  }

  /**
   * Registra el pago de un periodo completo.
   * - Primer pago o pago atrasado: el periodo empieza el día del pago.
   * - Pago anticipado: el periodo empieza donde terminaba el anterior. Solo se acepta
   *   desde EARLY_PAYMENT_WINDOW_DAYS antes del cobro: así un pago registrado dos veces
   *   (dos pantallas, un reintento) no adelanta la suscripción un mes de más.
   * El día de cobro se conserva: quien empezó el 31 paga el 28 en febrero y el 31 en marzo.
   */
  registerPayment({ amountCents, paidOn }: { amountCents: number; paidOn: CalendarDate }): PaymentPeriod {
    if (this.state.status === 'CANCELED' || this.state.endsOn !== null) {
      throw new SubscriptionRuleError(
        'La suscripción está cancelada: no acepta pagos. Si sigue en su periodo, deshaz la cancelación.',
      );
    }
    if (amountCents !== this.state.priceCents) {
      throw new SubscriptionRuleError(
        `El pago debe ser exactamente el precio de la suscripción (${this.state.priceCents} centavos).`,
      );
    }

    const next = this.state.nextBillingDate;
    // A tiempo = hasta el mismo día del cobro: continúa el periodo y conserva el día de cobro.
    const onTime = next !== null && paidOn <= next;
    if (onTime && daysBetween(paidOn, next) > EARLY_PAYMENT_WINDOW_DAYS) {
      throw new SubscriptionRuleError(
        `El periodo ya está pagado hasta el ${formatCalendarDate(next)}. Un pago anticipado se acepta desde ${EARLY_PAYMENT_WINDOW_DAYS} días antes.`,
      );
    }
    const periodStart = onTime ? next : paidOn;
    const billingDay = onTime
      ? (this.state.billingDay ?? Number(next.slice(8)))
      : Number(paidOn.slice(8));
    const periodEnd = addMonths(periodStart, this.state.intervalMonths, billingDay);

    this.state = { ...this.state, status: 'ACTIVE', nextBillingDate: periodEnd, billingDay };
    return {
      amountCents,
      baseCents: this.state.baseCents,
      vatCents: this.state.vatCents,
      paidOn,
      periodStart,
      periodEnd,
    };
  }

  /**
   * Cancelar no quita lo pagado: si el periodo sigue vigente, queda al día hasta su
   * último día y no renueva. Pendiente o vencida, se cancela el mismo día.
   */
  cancel(today: CalendarDate) {
    if (this.state.status === 'CANCELED' || this.state.endsOn !== null) {
      throw new SubscriptionRuleError('La suscripción ya está cancelada.');
    }
    const next = this.state.nextBillingDate;
    if (this.state.status === 'ACTIVE' && next !== null && today < next) {
      this.state = { ...this.state, canceledOn: today, endsOn: next };
      return;
    }
    this.state = { ...this.state, status: 'CANCELED', canceledOn: today, endsOn: today };
  }

  /** Deshace una cancelación que todavía no surtió efecto: vuelve a renovarse. */
  resume(today: CalendarDate) {
    const { status, endsOn } = this.state;
    if (status !== 'ACTIVE' || endsOn === null || today >= endsOn) {
      throw new SubscriptionRuleError('Solo se puede deshacer una cancelación que aún no termina.');
    }
    this.state = { ...this.state, canceledOn: null, endsOn: null };
  }
}
