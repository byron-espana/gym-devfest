-- CreateTable
CREATE TABLE "members" (
    "id" UUID NOT NULL,
    "business_id" UUID NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "document_id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "members_business_id_created_at_idx" ON "members"("business_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "members_business_id_phone_key" ON "members"("business_id", "phone");

-- CreateIndex
CREATE UNIQUE INDEX "members_business_id_document_id_key" ON "members"("business_id", "document_id");

-- AddForeignKey
ALTER TABLE "members" ADD CONSTRAINT "members_business_id_fkey" FOREIGN KEY ("business_id") REFERENCES "businesses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================
-- Multi-tenant con Row Level Security (ADR-0001, regla 1)
-- ============================================================
-- La API se conecta como mensualia_app (sin privilegios) y, en cada
-- transacción, fija app.business_id con el negocio del token de sesión.
-- Si no lo fija, current_setting devuelve NULL y la política no deja ver nada.

GRANT USAGE ON SCHEMA public TO mensualia_app;
GRANT SELECT ON businesses TO mensualia_app;
GRANT SELECT ON users TO mensualia_app;
GRANT SELECT, INSERT, UPDATE ON members TO mensualia_app;

-- Las tablas que creen migraciones futuras quedan con permisos de lectura y escritura,
-- y cada una debe activar su propia política RLS.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE ON TABLES TO mensualia_app;

ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE members FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON members
  USING (business_id = current_setting('app.business_id', TRUE)::uuid)
  WITH CHECK (business_id = current_setting('app.business_id', TRUE)::uuid);
