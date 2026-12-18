-- Cancelar deja la suscripción al día hasta el último día pagado (decisión del PO, 16 dic 2026).
ALTER TABLE "subscriptions" ADD COLUMN "ends_on" DATE;
UPDATE "subscriptions" SET "ends_on" = "canceled_on" WHERE "status" = 'CANCELED';

-- Cancelada: tiene fecha de pedido y de fin. Activa con cancelación pendiente: también, y termina
-- justo en su próximo cobro. Sin cancelación: ninguna de las dos.
ALTER TABLE "subscriptions" DROP CONSTRAINT subscriptions_canceled_check;
ALTER TABLE "subscriptions" ADD CONSTRAINT subscriptions_canceled_check CHECK (
  ((canceled_on IS NULL) = (ends_on IS NULL))
  AND (status <> 'CANCELED' OR canceled_on IS NOT NULL)
  AND (status <> 'PENDING' OR canceled_on IS NULL)
  AND (status <> 'ACTIVE' OR ends_on IS NULL OR ends_on = next_billing_date)
);
