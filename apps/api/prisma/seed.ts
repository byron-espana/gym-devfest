import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { splitVat } from '@mensualia/shared';
import { hashPassword } from '../src/modules/auth/password.js';
import { addMonths, todayIn } from '../src/modules/subscriptions/domain/calendar-date.js';
import { Subscription } from '../src/modules/subscriptions/domain/subscription.js';

/**
 * Datos semilla de la demo: Gym DevFest. Todo es ficticio.
 * La contraseña de la demo sale de SEED_PASSWORD (obligatoria): nunca va en el repo.
 */
export const DEMO_BUSINESS_ID = '00000000-0000-4000-8000-000000000001';
/** Segundo negocio: sirve para probar que un negocio nunca ve los datos de otro. */
export const OTHER_BUSINESS_ID = '00000000-0000-4000-8000-000000000002';
const password = process.env.SEED_PASSWORD ?? '';
if (!password) {
  throw new Error('Falta SEED_PASSWORD: la contraseña de los usuarios de la demo no va en el repo.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.MIGRATION_DATABASE_URL! }),
});

/**
 * Escribe los datos de un negocio como lo hace la API: en una transacción con app.business_id.
 * Las tablas con FORCE ROW LEVEL SECURITY aplican RLS también al dueño de las tablas.
 * En local no se nota porque el dueño es superusuario; en Cloud SQL no lo es.
 */
function asTenant<T>(businessId: string, work: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.business_id', ${businessId}, TRUE)`;
      return work(tx);
    },
    { timeout: 120_000 },
  );
}

async function main() {
  await prisma.business.upsert({
    where: { id: DEMO_BUSINESS_ID },
    update: {},
    create: { id: DEMO_BUSINESS_ID, name: 'Gym DevFest', slug: 'gym-devfest', memberLabel: 'socio' },
  });

  await prisma.business.upsert({
    where: { id: OTHER_BUSINESS_ID },
    update: {},
    create: { id: OTHER_BUSINESS_ID, name: 'Academia Demo', slug: 'academia-demo', memberLabel: 'alumno' },
  });

  const passwordHash = await hashPassword(password);
  const users = [
    { email: 'admin@gymdevfest.test', name: 'Andrea Vélez', role: 'OWNER' as const, businessId: DEMO_BUSINESS_ID },
    { email: 'seller@gymdevfest.test', name: 'Mateo Ordóñez', role: 'STAFF' as const, businessId: DEMO_BUSINESS_ID },
    { email: 'admin@academiademo.test', name: 'Lucía Paredes', role: 'OWNER' as const, businessId: OTHER_BUSINESS_ID },
  ];
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      // SEED_PASSWORD manda: volver a sembrar fija la contraseña de los usuarios de la demo.
      update: { passwordHash },
      create: { ...user, passwordHash },
    });
  }

  await asTenant(DEMO_BUSINESS_ID, async (tx) => {
    const plans = [
      { name: 'Mensual', description: 'Acceso ilimitado a la sala de máquinas', priceCents: 3500, intervalMonths: 1 },
      { name: 'Mensual + clases', description: 'Máquinas y todas las clases grupales', priceCents: 4500, intervalMonths: 1 },
      { name: 'Trimestral', description: 'Tres meses con 10 % de descuento', priceCents: 9450, intervalMonths: 3 },
      { name: 'Anual', description: 'Doce meses, el mejor precio', priceCents: 34500, intervalMonths: 12 },
    ];
    for (const plan of plans) {
      const { base, vat } = splitVat(plan.priceCents);
      await tx.plan.upsert({
        where: { businessId_name: { businessId: DEMO_BUSINESS_ID, name: plan.name } },
        update: {},
        create: { ...plan, businessId: DEMO_BUSINESS_ID, baseCents: base, vatCents: vat },
      });
    }

    // Socios ficticios. Los números de WhatsApp no son de nadie conocido: no enviarles mensajes reales.
    const members = [
      ['Camila', 'Andrade', '0122601818', '+593990000101', 'camila.andrade@example.com'],
      ['José', 'Cabrera', '0129083010', '+593990000102', 'jose.cabrera@example.com'],
      ['Valentina', 'Crespo', '0136131869', '+593990000103', 'valentina.crespo@example.com'],
      ['Sebastián', 'Malo', '0109139097', '+593990000104', 'sebastian.malo@example.com'],
      ['Daniela', 'Vintimilla', '0146030820', '+593990000105', 'daniela.vintimilla@example.com'],
      ['Martín', 'Jaramillo', '0126281948', '+593990000106', 'martin.jaramillo@example.com'],
      ['Isabella', 'Córdova', '0128710340', '+593990000107', 'isabella.cordova@example.com'],
      ['Nicolás', 'Astudillo', '0110520988', '+593990000108', 'nicolas.astudillo@example.com'],
      ['Emilia', 'Serrano', '0131275752', '+593990000109', 'emilia.serrano@example.com'],
      ['Joaquín', 'Peña', '0105423016', '+593990000110', 'joaquin.pena@example.com'],
      ['Renata', 'Moscoso', '0119871549', '+593990000111', 'renata.moscoso@example.com'],
      ['Andrés', 'Tamariz', '0124409871', '+593990000112', 'andres.tamariz@example.com'],
    ] as const;
    for (const [firstName, lastName, documentId, phone, email] of members) {
      await tx.member.upsert({
        where: { businessId_phone: { businessId: DEMO_BUSINESS_ID, phone } },
        update: {},
        create: { businessId: DEMO_BUSINESS_ID, firstName, lastName, documentId, phone, email },
      });
    }
  });
  await asTenant(OTHER_BUSINESS_ID, (tx) =>
    tx.member.upsert({
      where: { businessId_phone: { businessId: OTHER_BUSINESS_ID, phone: '+593990000201' } },
      update: {},
      create: {
        businessId: OTHER_BUSINESS_ID,
        firstName: 'Tomás',
        lastName: 'Ochoa',
        documentId: '0142199355',
        phone: '+593990000201',
        email: 'tomas.ochoa@example.com',
      },
    }),
  );
}

/**
 * Historial de demo: suscripciones con pagos de los últimos meses, para que el
 * panel muestre ingresos, socios al día, vencidos y por renovar. Usa el mismo
 * dominio que la API para calcular los periodos. Solo corre si no hay suscripciones.
 */
async function seedHistory() {
  await asTenant(DEMO_BUSINESS_ID, async (tx) => {
    if ((await tx.subscription.count({ where: { businessId: DEMO_BUSINESS_ID } })) > 0) return;

    const today = todayIn('America/Guayaquil');
    const reception = await prisma.user.findUniqueOrThrow({ where: { email: 'seller@gymdevfest.test' } });
    const plans = await tx.plan.findMany({ where: { businessId: DEMO_BUSINESS_ID } });
    const plan = (name: string) => plans.find((item) => item.name === name)!;
    const members = await tx.member.findMany({
      where: { businessId: DEMO_BUSINESS_ID },
      orderBy: { phone: 'asc' },
    });

    // [plan, meses desde el primer pago, ¿se atrasó en el último?, estado final]
    const stories: [string, number, number, 'pay' | 'late' | 'pending' | 'cancel'][] = [
      ['Mensual', 5, 0, 'pay'],
      ['Mensual + clases', 4, 3, 'pay'],
      ['Mensual', 3, 0, 'late'],
      ['Trimestral', 4, 0, 'pay'],
      ['Mensual', 2, 26, 'pay'],
      ['Anual', 2, 0, 'pay'],
      ['Mensual + clases', 5, 0, 'late'],
      ['Mensual', 1, 25, 'pay'],
      ['Mensual', 0, 0, 'pending'],
      ['Mensual + clases', 3, 10, 'pay'],
      ['Mensual', 2, 0, 'cancel'],
      ['Mensual', 4, 28, 'pay'],
    ];

    for (const [index, member] of members.entries()) {
      const [planName, monthsAgo, dayOffset, ending] = stories[index % stories.length];
      const chosen = plan(planName);
      const subscription = Subscription.create({ memberId: member.id, plan: chosen });
      const payments = [];

      if (ending !== 'pending') {
        let paidOn = addMonths(today, -monthsAgo);
        const shift = (date: string, days: number) => {
          const value = new Date(`${date}T00:00:00Z`);
          value.setUTCDate(value.getUTCDate() - days);
          return value.toISOString().slice(0, 10);
        };
        paidOn = shift(paidOn, dayOffset);
        while (paidOn <= today) {
          payments.push(subscription.registerPayment({ amountCents: chosen.priceCents, paidOn }));
          const next = subscription.nextBillingDate!;
          // Los "late" dejan de pagar después de su primer periodo.
          if (ending === 'late' && payments.length >= 1) break;
          paidOn = next;
        }
      }
      if (ending === 'cancel') subscription.cancel(today);

      const state = subscription.snapshot();
      const created = await tx.subscription.create({
        data: {
          businessId: DEMO_BUSINESS_ID,
          memberId: member.id,
          planId: chosen.id,
          status: state.status,
          priceCents: state.priceCents,
          baseCents: state.baseCents,
          vatCents: state.vatCents,
          intervalMonths: state.intervalMonths,
          nextBillingDate: state.nextBillingDate ? new Date(`${state.nextBillingDate}T00:00:00Z`) : null,
          billingDay: state.billingDay,
          canceledOn: state.canceledOn ? new Date(`${state.canceledOn}T00:00:00Z`) : null,
          endsOn: state.endsOn ? new Date(`${state.endsOn}T00:00:00Z`) : null,
        },
      });
      for (const [n, payment] of payments.entries()) {
        await tx.payment.create({
          data: {
            businessId: DEMO_BUSINESS_ID,
            subscriptionId: created.id,
            amountCents: payment.amountCents,
            baseCents: payment.baseCents,
            vatCents: payment.vatCents,
            method: n % 3 === 0 ? 'TRANSFER' : 'CASH',
            reference: n % 3 === 0 ? `TRF-${100200 + index * 10 + n}` : '',
            paidOn: new Date(`${payment.paidOn}T00:00:00Z`),
            periodStart: new Date(`${payment.periodStart}T00:00:00Z`),
            periodEnd: new Date(`${payment.periodEnd}T00:00:00Z`),
            idempotencyKey: `seed-${created.id}-${n}`,
            requestHash: 'seed',
            registeredById: reception.id,
          },
        });
      }
    }
  });
}

await main();
await seedHistory();
await prisma.$disconnect();
