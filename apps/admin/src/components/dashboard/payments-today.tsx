import Link from "next/link";
import { formatUsd } from "@mensualia/shared";
import { PAYMENT_METHOD } from "@/lib/subscriptions";
import type { DashboardSummary } from "@/lib/types";

/** Cobros registrados hoy: lo que recepción necesita para cuadrar la caja. */
export function PaymentsToday({ summary }: { summary: DashboardSummary }) {
  const { collectedToday, paymentsToday } = summary;
  return (
    <div className="space-y-3">
      <dl className="grid grid-cols-2 gap-3 rounded-lg bg-muted/50 p-3">
        <div>
          <dt className="text-xs text-muted-foreground">Efectivo en caja</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatUsd(collectedToday.cashCents)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Transferencias</dt>
          <dd className="text-lg font-semibold tabular-nums">
            {formatUsd(collectedToday.cents - collectedToday.cashCents)}
          </dd>
        </div>
      </dl>
      {paymentsToday.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">Todavía no hay cobros hoy.</p>
      ) : (
        <ul className="divide-y">
          {paymentsToday.map((payment) => (
            <li key={payment.id}>
              <Link
                href={`/panel/subscriptions/${payment.subscriptionId}`}
                className="-mx-2 flex items-center justify-between gap-4 rounded-md px-2 py-2.5 hover:bg-muted/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{payment.memberName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {PAYMENT_METHOD[payment.method]}
                    {payment.reference && ` · ${payment.reference}`} · {payment.registeredBy}
                  </p>
                </div>
                <p className="text-sm tabular-nums">{formatUsd(payment.amountCents)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {collectedToday.count > paymentsToday.length && (
        <p className="text-xs text-muted-foreground">
          Y {collectedToday.count - paymentsToday.length} cobros más.
        </p>
      )}
    </div>
  );
}
