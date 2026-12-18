import Link from "next/link";
import { formatUsd } from "@mensualia/shared";
import { daysBetween, formatCalendarDate } from "@/lib/format";
import type { SubscriptionSummary } from "@/lib/types";

function relative(days: number) {
  if (days === 0) return "hoy";
  if (days === 1) return "mañana";
  if (days > 1) return `en ${days} días`;
  return `hace ${-days} días`;
}

/** Lista corta de suscripciones con la fecha de cobro en palabras. */
export function SubscriptionList({
  items,
  today,
  empty,
}: {
  items: SubscriptionSummary[];
  today: string;
  empty: string;
}) {
  if (items.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{empty}</p>;
  }
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={item.id}>
          <Link
            href={`/panel/subscriptions/${item.id}`}
            className="-mx-2 flex items-center justify-between gap-4 rounded-md px-2 py-3 hover:bg-muted/50"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {item.member.firstName} {item.member.lastName}
              </p>
              <p className="truncate text-xs text-muted-foreground">{item.plan.name}</p>
            </div>
            <div className="text-right">
              <p className="text-sm tabular-nums">{formatUsd(item.priceCents)}</p>
              {item.nextBillingDate && (
                <p className="text-xs text-muted-foreground">
                  {formatCalendarDate(item.nextBillingDate)} ·{" "}
                  {relative(daysBetween(today, item.nextBillingDate))}
                </p>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
