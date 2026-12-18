import { statusOn, Subscription, SubscriptionRuleError } from './subscription.js';

const plan = { id: 'plan-1', priceCents: 3500, baseCents: 3043, vatCents: 457, intervalMonths: 1 };
const yearly = { ...plan, id: 'plan-12', priceCents: 34500, baseCents: 30000, vatCents: 4500, intervalMonths: 12 };
const quarterly = { ...plan, id: 'plan-3', priceCents: 9450, baseCents: 8217, vatCents: 1233, intervalMonths: 3 };

describe('Subscription', () => {
  describe('al crearse', () => {
    it('queda pendiente de pago y copia el precio del plan', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });

      expect(subscription.status).toBe('PENDING');
      expect(subscription.priceCents).toBe(3500);
      expect(subscription.nextBillingDate).toBeNull();
    });
  });

  describe('primer pago', () => {
    it('la activa y el periodo empieza el día del pago', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });

      const payment = subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      expect(subscription.status).toBe('ACTIVE');
      expect(payment).toMatchObject({ periodStart: '2026-12-19', periodEnd: '2027-01-19' });
      expect(subscription.nextBillingDate).toBe('2027-01-19');
    });

    it('un plan trimestral cubre tres meses', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan: quarterly });
      subscription.registerPayment({ amountCents: 9450, paidOn: '2026-12-19' });

      expect(subscription.nextBillingDate).toBe('2027-03-19');
    });

    it('rechaza un monto distinto al precio de la suscripción', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });

      expect(() => subscription.registerPayment({ amountCents: 3000, paidOn: '2026-12-19' })).toThrow(
        SubscriptionRuleError,
      );
      expect(subscription.status).toBe('PENDING');
    });
  });

  describe('renovación', () => {
    it('si paga antes de vencer, el nuevo periodo empieza donde terminaba el anterior', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      const payment = subscription.registerPayment({ amountCents: 3500, paidOn: '2027-01-15' });

      expect(payment.periodStart).toBe('2027-01-19');
      expect(subscription.nextBillingDate).toBe('2027-02-19');
    });

    it('si paga atrasado, el nuevo periodo empieza el día del pago', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      const payment = subscription.registerPayment({ amountCents: 3500, paidOn: '2027-02-03' });

      expect(payment.periodStart).toBe('2027-02-03');
      expect(subscription.nextBillingDate).toBe('2027-03-03');
    });
  });

  describe('estado según la fecha', () => {
    it('está activa hasta el día anterior al próximo cobro y vencida desde ese día', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      expect(subscription.statusOn('2027-01-18')).toBe('ACTIVE');
      expect(subscription.statusOn('2027-01-19')).toBe('PAST_DUE');
    });

    it('pendiente y cancelada no cambian con la fecha', () => {
      const pending = Subscription.create({ memberId: 'm-1', plan });
      expect(pending.statusOn('2030-01-01')).toBe('PENDING');

      const canceled = Subscription.create({ memberId: 'm-1', plan });
      canceled.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });
      canceled.cancel('2026-12-20');
      expect(canceled.statusOn('2030-01-01')).toBe('CANCELED');
    });

    it('la regla también está disponible sin reconstruir la entidad', () => {
      expect(statusOn('ACTIVE', '2027-01-19', null, '2027-01-19')).toBe('PAST_DUE');
      expect(statusOn('ACTIVE', '2027-01-19', null, '2027-01-18')).toBe('ACTIVE');
      expect(statusOn('ACTIVE', '2027-01-19', '2027-01-19', '2027-01-19')).toBe('CANCELED');
    });
  });

  describe('día de cobro a fin de mes', () => {
    it('quien empezó un 31 vuelve a pagar el 31 cuando el mes lo tiene', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2027-01-31' });
      expect(subscription.nextBillingDate).toBe('2027-02-28');

      subscription.registerPayment({ amountCents: 3500, paidOn: '2027-02-28' });
      expect(subscription.nextBillingDate).toBe('2027-03-31');

      subscription.registerPayment({ amountCents: 3500, paidOn: '2027-03-31' });
      expect(subscription.nextBillingDate).toBe('2027-04-30');
    });

    it('un plan anual que empieza el 29 de febrero renueva el 28 y vuelve al 29 en bisiesto', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan: yearly });
      subscription.registerPayment({ amountCents: 34500, paidOn: '2028-02-29' });
      expect(subscription.nextBillingDate).toBe('2029-02-28');
    });

    it('un trimestral que empieza el 30 de noviembre no se corre al 28', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan: quarterly });
      subscription.registerPayment({ amountCents: 9450, paidOn: '2026-11-30' });
      expect(subscription.nextBillingDate).toBe('2027-02-28');

      subscription.registerPayment({ amountCents: 9450, paidOn: '2027-02-28' });
      expect(subscription.nextBillingDate).toBe('2027-05-30');
    });
  });

  describe('pago anticipado', () => {
    it('se acepta desde 7 días antes del próximo cobro', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      const payment = subscription.registerPayment({ amountCents: 3500, paidOn: '2027-01-12' });
      expect(payment.periodStart).toBe('2027-01-19');
    });

    it('se rechaza antes de esa ventana: evita registrar dos veces el mismo pago', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      expect(() => subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' })).toThrow(
        SubscriptionRuleError,
      );
      expect(subscription.nextBillingDate).toBe('2027-01-19');
    });
  });

  describe('cancelación', () => {
    it('con el periodo pagado, sigue al día hasta la fecha pagada y luego queda cancelada', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      subscription.cancel('2026-12-20');

      expect(subscription.canceledOn).toBe('2026-12-20');
      expect(subscription.endsOn).toBe('2027-01-19');
      expect(subscription.statusOn('2027-01-18')).toBe('ACTIVE');
      expect(subscription.statusOn('2027-01-19')).toBe('CANCELED');
    });

    it('pendiente o vencida, se cancela el mismo día', () => {
      const pending = Subscription.create({ memberId: 'm-1', plan });
      pending.cancel('2026-12-20');
      expect(pending.status).toBe('CANCELED');
      expect(pending.endsOn).toBe('2026-12-20');

      const pastDue = Subscription.create({ memberId: 'm-1', plan });
      pastDue.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });
      pastDue.cancel('2027-02-01');
      expect(pastDue.statusOn('2027-02-01')).toBe('CANCELED');
    });

    it('no acepta pagos después de cancelada, aunque siga en su periodo', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });
      subscription.cancel('2026-12-20');

      expect(() => subscription.registerPayment({ amountCents: 3500, paidOn: '2027-01-15' })).toThrow(
        SubscriptionRuleError,
      );
    });

    it('no se cancela dos veces', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.cancel('2026-12-20');

      expect(() => subscription.cancel('2026-12-21')).toThrow(SubscriptionRuleError);
    });

    it('la cancelación se puede deshacer mientras el periodo pagado no termina', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });
      subscription.cancel('2026-12-20');

      subscription.resume('2027-01-10');

      expect(subscription.endsOn).toBeNull();
      expect(subscription.canceledOn).toBeNull();
      expect(subscription.statusOn('2027-01-19')).toBe('PAST_DUE');
    });

    it('cancelar el mismo día del cobro la cancela de inmediato', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });

      subscription.cancel('2027-01-19');

      expect(subscription.status).toBe('CANCELED');
      expect(subscription.endsOn).toBe('2027-01-19');
    });

    it('deshecha el último día vigente, acepta el pago anticipado de ese mismo día', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });
      subscription.cancel('2026-12-20');

      subscription.resume('2027-01-18');
      const payment = subscription.registerPayment({ amountCents: 3500, paidOn: '2027-01-18' });

      expect(payment.periodStart).toBe('2027-01-19');
      expect(subscription.nextBillingDate).toBe('2027-02-19');
    });

    it('no se deshace una suscripción pendiente ni una ya cancelada', () => {
      const pending = Subscription.create({ memberId: 'm-1', plan });
      expect(() => pending.resume('2026-12-20')).toThrow(SubscriptionRuleError);

      pending.cancel('2026-12-20');
      expect(() => pending.resume('2026-12-20')).toThrow(SubscriptionRuleError);
    });

    it('no se deshace una cancelación que ya surtió efecto', () => {
      const subscription = Subscription.create({ memberId: 'm-1', plan });
      subscription.registerPayment({ amountCents: 3500, paidOn: '2026-12-19' });
      subscription.cancel('2026-12-20');

      expect(() => subscription.resume('2027-01-19')).toThrow(SubscriptionRuleError);
    });
  });

  it('se reconstruye desde lo guardado sin perder el estado', () => {
    const subscription = Subscription.restore({
      id: 's-1',
      memberId: 'm-1',
      planId: 'plan-1',
      status: 'ACTIVE',
      priceCents: 3500,
      baseCents: 3043,
      vatCents: 457,
      intervalMonths: 1,
      nextBillingDate: '2027-01-19',
      billingDay: 19,
      canceledOn: null,
      endsOn: null,
    });

    expect(subscription.statusOn('2027-01-20')).toBe('PAST_DUE');
  });
});
