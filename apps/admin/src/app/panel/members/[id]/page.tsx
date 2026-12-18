import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { formatUsd } from "@mensualia/shared";
import { PageHeader } from "@/components/layout/page-header";
import { EditMemberForm } from "@/components/members/edit-member-form";
import { StatusBadge } from "@/components/subscriptions/status-badge";
import { SubscribeForm } from "@/components/subscriptions/subscribe-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, ApiError } from "@/lib/api";
import { dayBefore, formatCalendarDate, formatDate } from "@/lib/format";
import type { Member, Paginated, Plan, SubscriptionSummary } from "@/lib/types";

type Params = Promise<{ id: string }>;

async function loadMember(id: string) {
  try {
    return await api<Member>(`/members/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      notFound();
    }
    throw error;
  }
}

async function MemberDetail({ params }: { params: Params }) {
  const { id } = await params;
  const member = await loadMember(id);

  return (
    <>
      <PageHeader
        title={`${member.firstName} ${member.lastName}`}
        description={`Registrado el ${formatDate(member.createdAt)}`}
      />
      <Card>
        <CardHeader>
          <CardTitle>Datos personales</CardTitle>
          <CardDescription>Su documento de identidad y cómo contactarlo.</CardDescription>
        </CardHeader>
        <CardContent>
          <EditMemberForm member={member} />
        </CardContent>
      </Card>
    </>
  );
}

/** La suscripción abierta del socio (si tiene) y su historial; si no, el formulario para suscribirlo. */
async function MemberSubscriptions({ params }: { params: Params }) {
  const { id } = await params;
  let history: Paginated<SubscriptionSummary>;
  let plans: Plan[];
  try {
    [history, plans] = await Promise.all([
      api<Paginated<SubscriptionSummary>>(`/subscriptions?memberId=${encodeURIComponent(id)}&pageSize=20`),
      api<Plan[]>("/plans?active=true"),
    ]);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
  const open = history.items.find((item) => item.status !== "CANCELED");

  return (
    <Card>
      <CardHeader>
        <CardTitle>Suscripción</CardTitle>
        <CardDescription>
          {!open
            ? "Elige un plan para suscribirlo."
            : open.endsOn
              ? "Su suscripción está cancelada y sigue vigente hasta su último día pagado."
              : "El socio tiene una suscripción abierta."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!open &&
          (plans.length > 0 ? (
            <SubscribeForm memberId={id} plans={plans} />
          ) : (
            <p className="text-sm text-muted-foreground">No hay planes activos. Crea uno en Planes.</p>
          ))}
        {history.items.length > 0 && (
          <ul className="divide-y rounded-lg border">
            {history.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/panel/subscriptions/${item.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-muted/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.plan.name}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatUsd(item.priceCents)}
                      {item.status === "CANCELED" && item.endsOn
                        ? ` · terminó el ${formatCalendarDate(item.endsOn)}`
                        : item.endsOn
                          ? ` · cancelada, al día hasta el ${formatCalendarDate(dayBefore(item.endsOn))}`
                          : item.nextBillingDate
                          ? ` · próximo cobro ${formatCalendarDate(item.nextBillingDate)}`
                          : " · sin pagos aún"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.status} />
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default function MemberPage({ params }: { params: Params }) {
  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/panel/members" />} nativeButton={false}>
          <ArrowLeft />
          Volver
        </Button>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <MemberDetail params={params} />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <MemberSubscriptions params={params} />
      </Suspense>
    </>
  );
}
