-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('PENDING', 'ACTIVE', 'CANCELED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'TRANSFER');

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'PENDING',
    "price_cents" INTEGER NOT NULL,
    "base_cents" INTEGER NOT NULL,
    "vat_cents" INTEGER NOT NULL,
    "interval_months" INTEGER NOT NULL,
    "next_billing_date" DATE,
    "canceled_on" DATE,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "base_cents" INTEGER NOT NULL,
    "vat_cents" INTEGER NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "reference" TEXT NOT NULL DEFAULT '',
    "paid_on" DATE NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "registered_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscriptions_business_id_status_next_billing_date_idx" ON "subscriptions"("business_id", "status", "next_billing_date");

-- CreateIndex
CREATE INDEX "subscriptions_member_id_idx" ON "subscriptions"("member_id");

-- CreateIndex
CREATE INDEX "payments_business_id_paid_on_idx" ON "payments"("business_id", "paid_on");

-- CreateIndex
CREATE INDEX "payments_subscription_id_idx" ON "payments"("subscription_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_business_id_idempotency_key_key" ON "payments"("business_id", "idempotency_key");

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_registered_by_id_fkey" FOREIGN KEY ("registered_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Un socio tiene a lo sumo una suscripción abierta (pendiente o activa).
CREATE UNIQUE INDEX subscriptions_one_open_per_member
  ON subscriptions (member_id) WHERE status <> 'CANCELED';

-- Montos coherentes, igual que en plans.
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_amounts_check
  CHECK (price_cents > 0 AND base_cents + vat_cents = price_cents);
ALTER TABLE payments ADD CONSTRAINT payments_amounts_check
  CHECK (amount_cents > 0 AND base_cents + vat_cents = amount_cents);
ALTER TABLE payments ADD CONSTRAINT payments_period_check CHECK (period_end > period_start);

-- Permisos (ADR-0001): los pagos son inmutables, la API solo los lee y los crea.
GRANT SELECT, INSERT, UPDATE ON subscriptions TO mensualia_app;
GRANT SELECT, INSERT ON payments TO mensualia_app;

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON subscriptions
  USING (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON payments
  USING (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid);
