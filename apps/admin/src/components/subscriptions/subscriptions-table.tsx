import Link from "next/link";
import { CreditCard } from "lucide-react";
import { formatUsd } from "@mensualia/shared";
import { LinkRow } from "@/components/shared/link-row";
import { Pagination } from "@/components/shared/pagination";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { dayBefore, formatCalendarDate } from "@/lib/format";
import { intervalLabel } from "@/lib/plans";
import type { Paginated, SubscriptionSummary } from "@/lib/types";
import { StatusBadge } from "./status-badge";

export function SubscriptionsTable({
  data,
  params,
}: {
  data: Paginated<SubscriptionSummary>;
  params: Record<string, string | undefined>;
}) {
  if (data.total === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CreditCard />
          </EmptyMedia>
          <EmptyTitle>No hay suscripciones aquí</EmptyTitle>
          <EmptyDescription>
            Para suscribir a alguien, abre su ficha en Socios y elige un plan.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Socio</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="hidden md:table-cell">Próximo cobro</TableHead>
              <TableHead className="text-right">Precio</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <LinkRow key={item.id} href={`/panel/subscriptions/${item.id}`}>
                <TableCell className="font-medium">
                  <Link href={`/panel/subscriptions/${item.id}`} className="hover:underline underline-offset-4">
                    {item.member.firstName} {item.member.lastName}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{item.plan.name}</TableCell>
                <TableCell>
                  <StatusBadge status={item.status} />
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {item.status === "CANCELED" || !item.nextBillingDate
                    ? "—"
                    : item.endsOn
                      ? `Al día hasta el ${formatCalendarDate(dayBefore(item.endsOn))}`
                      : formatCalendarDate(item.nextBillingDate)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatUsd(item.priceCents)}
                  <span className="block text-xs text-muted-foreground">
                    {intervalLabel(item.intervalMonths)}
                  </span>
                </TableCell>
              </LinkRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pagination
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        basePath="/panel/subscriptions"
        params={params}
      />
    </div>
  );
}
