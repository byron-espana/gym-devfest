-- Tasa de IVA usada al separar el precio de cada plan (revisión de feature/plans).
ALTER TABLE "plans" ADD COLUMN "vat_rate" INTEGER NOT NULL DEFAULT 15;
ALTER TABLE plans ADD CONSTRAINT plans_vat_rate_check CHECK (vat_rate BETWEEN 0 AND 100);
