-- Endurece suscripciones y pagos tras la revisión del TL (feature/subscriptions).

-- 1. FK compuestas: una suscripción o un pago no puede apuntar a datos de otro negocio,
--    aunque un camino futuro se salte las validaciones del servicio (la revisión de FK ignora RLS).
CREATE UNIQUE INDEX "members_business_id_id_key" ON "members"("business_id", "id");
CREATE UNIQUE INDEX "plans_business_id_id_key" ON "plans"("business_id", "id");
CREATE UNIQUE INDEX "subscriptions_business_id_id_key" ON "subscriptions"("business_id", "id");

ALTER TABLE "subscriptions" DROP CONSTRAINT "subscriptions_member_id_fkey";
ALTER TABLE "subscriptions" DROP CONSTRAINT "subscriptions_plan_id_fkey";
ALTER TABLE "payments" DROP CONSTRAINT "payments_subscription_id_fkey";

ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_business_id_member_id_fkey"
  FOREIGN KEY ("business_id", "member_id") REFERENCES "members"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_business_id_plan_id_fkey"
  FOREIGN KEY ("business_id", "plan_id") REFERENCES "plans"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "payments" ADD CONSTRAINT "payments_business_id_subscription_id_fkey"
  FOREIGN KEY ("business_id", "subscription_id") REFERENCES "subscriptions"("business_id", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- 2. Día de cobro (ancla). Las suscripciones existentes toman el día de su próximo cobro.
ALTER TABLE "subscriptions" ADD COLUMN "billing_day" INTEGER;
UPDATE "subscriptions" SET "billing_day" = EXTRACT(DAY FROM "next_billing_date") WHERE "next_billing_date" IS NOT NULL;
ALTER TABLE "subscriptions" ADD CONSTRAINT subscriptions_billing_day_check CHECK (billing_day BETWEEN 1 AND 31);

-- 3. Estados coherentes: activa siempre tiene próximo cobro; cancelada siempre tiene fecha.
ALTER TABLE "subscriptions" ADD CONSTRAINT subscriptions_active_check
  CHECK (status <> 'ACTIVE' OR (next_billing_date IS NOT NULL AND billing_day IS NOT NULL));
ALTER TABLE "subscriptions" ADD CONSTRAINT subscriptions_canceled_check
  CHECK ((status = 'CANCELED') = (canceled_on IS NOT NULL));

-- 4. Listado ordenado por fecha de creación sin ordenar toda la tabla.
CREATE INDEX "subscriptions_business_id_created_at_idx" ON "subscriptions"("business_id", "created_at" DESC);

-- 5. Huella del pago para la idempotencia. Los pagos anteriores quedan con una huella vacía.
ALTER TABLE "payments" ADD COLUMN "request_hash" TEXT NOT NULL DEFAULT '';
ALTER TABLE "payments" ALTER COLUMN "request_hash" DROP DEFAULT;

-- 6. Un pago es inmutable: borrar al usuario que lo registró no puede cambiarlo.
ALTER TABLE "payments" DROP CONSTRAINT "payments_registered_by_id_fkey";
ALTER TABLE "payments" ALTER COLUMN "registered_by_id" SET NOT NULL;
ALTER TABLE "payments" ADD CONSTRAINT "payments_registered_by_id_fkey"
  FOREIGN KEY ("registered_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
