import { createHash } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService, type TenantTransaction } from '../../../database/prisma.service.js';
import { Prisma, type Role } from '../../../generated/prisma/client.js';
import {
  addMonths,
  daysBetween,
  formatCalendarDate,
  todayIn,
  type CalendarDate,
} from '../domain/calendar-date.js';
import { statusOn, Subscription, SubscriptionRuleError } from '../domain/subscription.js';
import type {
  CreateSubscriptionInput,
  ListSubscriptionsQuery,
  RegisterPaymentInput,
  StatusFilter,
} from '../http/subscriptions.schemas.js';
import { addDays, toCalendarDate, toDbDate } from '../infrastructure/dates.js';
import { SubscriptionsRepository } from '../infrastructure/subscriptions.repository.js';

const listSelect = {
  id: true,
  status: true,
  priceCents: true,
  intervalMonths: true,
  nextBillingDate: true,
  canceledOn: true,
  endsOn: true,
  createdAt: true,
  member: { select: { id: true, firstName: true, lastName: true, phone: true } },
  plan: { select: { id: true, name: true } },
} as const;

type ListRow = Prisma.SubscriptionGetPayload<{ select: typeof listSelect }>;

/** Hasta cuántos días atrás se puede registrar un pago. Ojo: puede tocar el mes anterior. */
export const MAX_BACKDATE_DAYS = 31;

/** Casos de uso de suscripciones. Las reglas viven en domain/subscription.ts. */
@Injectable()
export class SubscriptionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repository: SubscriptionsRepository,
  ) {}

  async list(businessId: string, query: ListSubscriptionsQuery) {
    return this.prisma.withTenant(businessId, async (tx) => {
      const today = await this.today(tx, businessId);
      const where: Prisma.SubscriptionWhereInput = {
        businessId,
        ...statusWhere(query.status, today),
        ...(query.memberId ? { memberId: query.memberId } : {}),
      };
      if (query.search) {
        const contains = { contains: query.search, mode: 'insensitive' as const };
        where.member = { OR: [{ firstName: contains }, { lastName: contains }, { phone: contains }] };
      }
      const rows = await tx.subscription.findMany({
        where,
        select: listSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      });
      const total = await tx.subscription.count({ where });
      return {
        items: rows.map((row) => present(row, today)),
        total,
        page: query.page,
        pageSize: query.pageSize,
      };
    });
  }

  async get(businessId: string, id: string) {
    return this.prisma.withTenant(businessId, async (tx) => {
      const today = await this.today(tx, businessId);
      const row = await tx.subscription.findFirst({
        where: { id, businessId },
        select: {
          ...listSelect,
          baseCents: true,
          vatCents: true,
          payments: {
            select: {
              id: true,
              amountCents: true,
              method: true,
              reference: true,
              paidOn: true,
              periodStart: true,
              periodEnd: true,
              createdAt: true,
              registeredBy: { select: { name: true } },
            },
            orderBy: [{ paidOn: 'desc' }, { createdAt: 'desc' }],
          },
        },
      });
      if (!row) {
        throw new NotFoundException('No encontramos esa suscripción.');
      }
      return {
        ...present(row, today),
        baseCents: row.baseCents,
        vatCents: row.vatCents,
        payments: row.payments.map((payment) => ({
          ...payment,
          paidOn: toCalendarDate(payment.paidOn),
          periodStart: toCalendarDate(payment.periodStart),
          periodEnd: toCalendarDate(payment.periodEnd),
          registeredBy: payment.registeredBy?.name ?? null,
        })),
      };
    });
  }

  async create(businessId: string, { memberId, planId }: CreateSubscriptionInput) {
    let id: string;
    try {
      id = await this.prisma.withTenant(businessId, async (tx) => {
        const member = await tx.member.findFirst({
          where: { id: memberId, businessId },
          select: { id: true },
        });
        if (!member) throw new NotFoundException('No encontramos ese socio.');
        const plan = await tx.plan.findFirst({ where: { id: planId, businessId } });
        if (!plan) throw new NotFoundException('No encontramos ese plan.');
        if (!plan.active) throw new ConflictException('Ese plan ya no está disponible.');

        // Una cancelación que ya terminó libera al socio para suscribirse de nuevo.
        const today = await this.today(tx, businessId);
        await this.repository.settleEnded(tx, businessId, memberId, today);
        const ending = await tx.subscription.findFirst({
          where: { businessId, memberId, status: 'ACTIVE', endsOn: { gt: toDbDate(today) } },
          select: { endsOn: true },
        });
        if (ending?.endsOn) {
          throw new ConflictException(
            `Su suscripción actual está cancelada y sigue al día hasta el ` +
              `${formatCalendarDate(addDays(toCalendarDate(ending.endsOn), -1))}. ` +
              `Podrás suscribirlo desde el ${formatCalendarDate(toCalendarDate(ending.endsOn))}, o deshacer la cancelación.`,
          );
        }
        const subscription = Subscription.create({ memberId, plan });
        return (await this.repository.insert(tx, businessId, subscription)).id;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException(
          'El socio ya tiene una suscripción abierta. Cancélala antes de crear otra.',
        );
      }
      throw error;
    }
    return this.get(businessId, id);
  }

  /**
   * Registra un pago hecho en recepción (efectivo o transferencia).
   * Idempotente: la misma Idempotency-Key con el mismo pago responde el pago ya registrado;
   * con otro pago o con otra suscripción, se rechaza. Nunca responde éxito sin comprobarlo.
   */
  async registerPayment(
    businessId: string,
    userId: string,
    id: string,
    input: RegisterPaymentInput,
    idempotencyKey: string,
  ) {
    const requestHash = fingerprint(id, input);
    try {
      await this.prisma.withTenant(businessId, async (tx) => {
        // Primero el bloqueo: dos pagos simultáneos de la misma suscripción se hacen en fila.
        const subscription = await this.repository.findForUpdate(tx, businessId, id);
        if (!subscription) throw new NotFoundException('No encontramos esa suscripción.');

        const existing = await this.repository.findPaymentByKey(tx, businessId, idempotencyKey);
        if (existing) {
          assertSamePayment(existing, id, requestHash);
          return;
        }

        const today = await this.today(tx, businessId);
        const paidOn = input.paidOn ?? today;
        if (paidOn > today) {
          throw new BadRequestException('La fecha del pago no puede ser futura.');
        }
        if (daysBetween(paidOn, today) > MAX_BACKDATE_DAYS) {
          throw new BadRequestException(
            `Solo se pueden registrar pagos de los últimos ${MAX_BACKDATE_DAYS} días.`,
          );
        }

        const period = applyRule(() =>
          subscription.registerPayment({ amountCents: input.amountCents, paidOn }),
        );
        await this.repository.save(tx, id, subscription);
        await this.repository.insertPayment(tx, {
          businessId,
          subscriptionId: id,
          period,
          method: input.method,
          reference: input.reference,
          idempotencyKey,
          requestHash,
          registeredById: userId,
        });
      });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
      if (error.code === 'P2028') {
        throw new ServiceUnavailableException('Hay otro pago en curso. Intenta de nuevo en unos segundos.');
      }
      if (error.code !== 'P2002') throw error;
      // Otra petición con la misma clave ganó la carrera (quizá sobre otra suscripción):
      // se vuelve a leer lo que quedó guardado y solo se responde éxito si es este mismo pago.
      const existing = await this.prisma.withTenant(businessId, (tx) =>
        this.repository.findPaymentByKey(tx, businessId, idempotencyKey),
      );
      if (!existing) throw error;
      assertSamePayment(existing, id, requestHash);
    }
    return this.get(businessId, id);
  }

  async cancel(businessId: string, id: string) {
    await this.prisma.withTenant(businessId, async (tx) => {
      const subscription = await this.repository.findForUpdate(tx, businessId, id);
      if (!subscription) throw new NotFoundException('No encontramos esa suscripción.');
      const today = await this.today(tx, businessId);
      applyRule(() => subscription.cancel(today));
      await this.repository.save(tx, id, subscription);
    });
    return this.get(businessId, id);
  }

  /** Deshace una cancelación que aún no termina: la suscripción vuelve a renovarse. */
  async resume(businessId: string, id: string) {
    await this.prisma.withTenant(businessId, async (tx) => {
      const subscription = await this.repository.findForUpdate(tx, businessId, id);
      if (!subscription) throw new NotFoundException('No encontramos esa suscripción.');
      const today = await this.today(tx, businessId);
      applyRule(() => subscription.resume(today));
      await this.repository.save(tx, id, subscription);
    });
    return this.get(businessId, id);
  }

  /**
   * Números del inicio del panel. Todos ven la operación del día (a quién cobrar, cuadre de caja);
   * los ingresos del negocio solo los ve el dueño, y se filtran aquí, no en la pantalla.
   */
  async summary(businessId: string, role: Role) {
    return this.prisma.withTenant(businessId, async (tx) => {
      const today = await this.today(tx, businessId);
      const day = toDbDate(today);

      // Los tres contadores en una sola consulta. Misma regla que statusWhere / statusOn
      // (la prueba e2e "cancelación diferida" compara contadores, lista y detalle).
      const [counts] = await tx.$queryRaw<{ active: number; pastDue: number; pending: number }[]>`
        SELECT
          COUNT(*) FILTER (WHERE status = 'ACTIVE' AND next_billing_date > ${day})::int AS "active",
          COUNT(*) FILTER (WHERE status = 'ACTIVE' AND next_billing_date <= ${day} AND ends_on IS NULL)::int AS "pastDue",
          COUNT(*) FILTER (WHERE status = 'PENDING')::int AS "pending"
        FROM subscriptions
        WHERE business_id = ${businessId}::uuid`;

      // Cuadre de caja: totales por forma de pago en la base, y solo los últimos 8 en detalle.
      const totals = await tx.payment.groupBy({
        by: ['method'],
        where: { businessId, paidOn: day },
        _sum: { amountCents: true },
        _count: true,
      });
      const paymentsToday = await tx.payment.findMany({
        where: { businessId, paidOn: day },
        take: 8,
        select: {
          id: true,
          amountCents: true,
          method: true,
          reference: true,
          createdAt: true,
          registeredBy: { select: { name: true } },
          subscription: {
            select: {
              id: true,
              member: { select: { firstName: true, lastName: true } },
              plan: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const dueSoon = await tx.subscription.findMany({
        where: {
          businessId,
          status: 'ACTIVE',
          endsOn: null,
          nextBillingDate: { gt: day, lte: toDbDate(addDays(today, 7)) },
        },
        select: listSelect,
        orderBy: { nextBillingDate: 'asc' },
        take: 5,
      });
      const overdue = await tx.subscription.findMany({
        where: { businessId, ...statusWhere('PAST_DUE', today) },
        select: listSelect,
        orderBy: { nextBillingDate: 'asc' },
        take: 5,
      });

      return {
        today,
        ...counts,
        collectedToday: {
          count: totals.reduce((sum, row) => sum + row._count, 0),
          cents: totals.reduce((sum, row) => sum + (row._sum.amountCents ?? 0), 0),
          cashCents: totals.find((row) => row.method === 'CASH')?._sum.amountCents ?? 0,
        },
        paymentsToday: paymentsToday.map((payment) => ({
          id: payment.id,
          amountCents: payment.amountCents,
          method: payment.method,
          reference: payment.reference,
          registeredBy: payment.registeredBy.name,
          subscriptionId: payment.subscription.id,
          memberName: `${payment.subscription.member.firstName} ${payment.subscription.member.lastName}`,
          planName: payment.subscription.plan.name,
        })),
        dueSoon: dueSoon.map((row) => present(row, today)),
        overdue: overdue.map((row) => present(row, today)),
        revenue: role === 'OWNER' ? await this.revenue(tx, businessId, today) : null,
      };
    });
  }

  /** Ingresos del mes y de los últimos 6 meses. Solo para el dueño. */
  private async revenue(tx: TenantTransaction, businessId: string, today: CalendarDate) {
    const monthStart = `${today.slice(0, 7)}-01`;
    const firstMonth = addMonths(monthStart, -5);
    const month = await tx.payment.aggregate({
      where: { businessId, paidOn: { gte: toDbDate(monthStart) } },
      _sum: { amountCents: true },
      _count: true,
    });
    const rows = await tx.$queryRaw<{ month: string; cents: number }[]>`
      SELECT to_char(date_trunc('month', paid_on), 'YYYY-MM') AS month,
             SUM(amount_cents)::int AS cents
      FROM payments
      WHERE business_id = ${businessId}::uuid AND paid_on >= ${toDbDate(firstMonth)}
      GROUP BY 1
      ORDER BY 1`;
    return {
      thisMonthCents: month._sum.amountCents ?? 0,
      paymentsThisMonth: month._count,
      byMonth: Array.from({ length: 6 }, (_, index) => {
        const key = addMonths(firstMonth, index).slice(0, 7);
        return { month: key, cents: rows.find((row) => row.month === key)?.cents ?? 0 };
      }),
    };
  }

  private today(tx: TenantTransaction, businessId: string) {
    return this.repository.businessToday(tx, businessId, todayIn);
  }
}

/** Huella del pago pedido: misma clave + otra huella = otro pago con una clave reutilizada. */
function fingerprint(subscriptionId: string, input: RegisterPaymentInput) {
  const canonical = JSON.stringify([
    subscriptionId,
    input.amountCents,
    input.method,
    input.reference,
    input.paidOn ?? null,
  ]);
  return createHash('sha256').update(canonical).digest('hex');
}

function assertSamePayment(
  existing: { subscriptionId: string; requestHash: string },
  subscriptionId: string,
  requestHash: string,
) {
  if (existing.subscriptionId !== subscriptionId) {
    throw new ConflictException('Ese Idempotency-Key ya se usó para otra suscripción.');
  }
  if (existing.requestHash !== requestHash) {
    throw new UnprocessableEntityException(
      'Ese Idempotency-Key ya se usó con otros datos de pago. Cierra el diálogo y vuelve a registrar.',
    );
  }
}

/** Traduce una regla del dominio rota en un 409 de la API. */
function applyRule<T>(operation: () => T): T {
  try {
    return operation();
  } catch (error) {
    if (error instanceof SubscriptionRuleError) throw new ConflictException(error.message);
    throw error;
  }
}

/**
 * Vencida = activa cuyo próximo cobro ya llegó y nadie pidió cancelar.
 * Cancelada = cancelada, o activa cuya cancelación ya llegó a su fin. Se calcula, no se guarda.
 */
function statusWhere(
  status: StatusFilter | undefined,
  today: CalendarDate,
): Prisma.SubscriptionWhereInput {
  switch (status) {
    case 'ACTIVE':
      return { status: 'ACTIVE', nextBillingDate: { gt: toDbDate(today) } };
    case 'PAST_DUE':
      return { status: 'ACTIVE', endsOn: null, nextBillingDate: { lte: toDbDate(today) } };
    case 'CANCELED':
      // Misma forma que statusOn: activa, con cancelación pedida y su último día ya llegó.
      return {
        OR: [
          { status: 'CANCELED' },
          { status: 'ACTIVE', endsOn: { not: null }, nextBillingDate: { lte: toDbDate(today) } },
        ],
      };
    case 'PENDING':
      return { status };
    default:
      return {};
  }
}

function present(row: ListRow, today: CalendarDate) {
  const nextBillingDate = row.nextBillingDate ? toCalendarDate(row.nextBillingDate) : null;
  // La regla de "vencida" vive en el dominio: no se repite aquí.
  const endsOn = row.endsOn ? toCalendarDate(row.endsOn) : null;
  const status = statusOn(row.status, nextBillingDate, endsOn, today);
  return {
    id: row.id,
    status,
    priceCents: row.priceCents,
    intervalMonths: row.intervalMonths,
    nextBillingDate,
    canceledOn: row.canceledOn ? toCalendarDate(row.canceledOn) : null,
    endsOn,
    createdAt: row.createdAt,
    member: row.member,
    plan: row.plan,
  };
}
