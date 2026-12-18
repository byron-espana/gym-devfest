-- CreateTable
CREATE TABLE "plans" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "price_cents" INTEGER NOT NULL,
    "base_cents" INTEGER NOT NULL,
    "vat_cents" INTEGER NOT NULL,
    "interval_months" INTEGER NOT NULL DEFAULT 1,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "plans_business_id_name_key" ON "plans"("business_id", "name");

-- AddForeignKey
ALTER TABLE "plans" ADD CONSTRAINT "plans_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Montos coherentes: siempre en centavos positivos y base + IVA = precio.
ALTER TABLE plans ADD CONSTRAINT plans_amounts_check
  CHECK (price_cents > 0 AND base_cents >= 0 AND vat_cents >= 0 AND base_cents + vat_cents = price_cents);
ALTER TABLE plans ADD CONSTRAINT plans_interval_check CHECK (interval_months IN (1, 3, 6, 12));

-- Permisos y aislamiento por negocio (ver ADR-0001).
GRANT SELECT, INSERT, UPDATE ON plans TO mensualia_app;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON plans
  USING (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid)
  WITH CHECK (business_id = NULLIF(current_setting('app.business_id', TRUE), '')::uuid);
