import { Suspense } from "react";
import { Banknote, CircleAlert, CircleCheck, CircleDashed, Wallet } from "lucide-react";
import { formatUsd } from "@mensualia/shared";
import { PaymentsToday } from "@/components/dashboard/payments-today";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { StatCard } from "@/components/dashboard/stat-card";
import { SubscriptionList } from "@/components/dashboard/subscription-list";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { getProfile } from "@/lib/profile";
import type { DashboardSummary } from "@/lib/types";

async function Greeting() {
  const profile = await getProfile();
  const firstName = profile.name.split(" ")[0];
  return (
    <PageHeader
      title={`Hola, ${firstName}`}
      description={`Así va ${profile.business.name} este mes.`}
    />
  );
}

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/**
 * El dueño ve los ingresos del negocio; recepción ve la operación y la caja del día.
 * La API decide qué datos manda según el rol: aquí solo se acomodan.
 */
async function Dashboard() {
  const summary = await api<DashboardSummary>("/dashboard/summary");
  const { revenue } = summary;

  const operations = (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Cobros de hoy</CardTitle>
          <CardDescription>
            {plural(summary.collectedToday.count, "pago registrado", "pagos registrados")} ·{" "}
            {formatUsd(summary.collectedToday.cents)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PaymentsToday summary={summary} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Por renovar esta semana</CardTitle>
          <CardDescription>Su periodo termina en los próximos 7 días.</CardDescription>
        </CardHeader>
        <CardContent>
          <SubscriptionList
            items={summary.dueSoon}
            today={summary.today}
            empty="Nadie renueva esta semana."
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Vencidas</CardTitle>
          <CardDescription>Las más antiguas primero.</CardDescription>
        </CardHeader>
        <CardContent>
          <SubscriptionList
            items={summary.overdue}
            today={summary.today}
            empty="No hay suscripciones vencidas."
          />
        </CardContent>
      </Card>
    </>
  );

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Al día"
          value={String(summary.active)}
          hint="Suscripciones con el periodo pagado"
          icon={CircleCheck}
        />
        <StatCard
          title="Vencidas"
          value={String(summary.pastDue)}
          hint="Pasó la fecha de cobro sin pago"
          icon={CircleAlert}
        />
        <StatCard
          title="Pendientes de pago"
          value={String(summary.pending)}
          hint="Aún no pagan el primer periodo"
          icon={CircleDashed}
        />
        {revenue ? (
          <StatCard
            title="Ingresos del mes"
            value={formatUsd(revenue.thisMonthCents)}
            hint={plural(revenue.paymentsThisMonth, "pago registrado", "pagos registrados")}
            icon={Wallet}
          />
        ) : (
          <StatCard
            title="Cobrado hoy"
            value={formatUsd(summary.collectedToday.cents)}
            hint={`${formatUsd(summary.collectedToday.cashCents)} en efectivo`}
            icon={Banknote}
          />
        )}
      </div>
      {revenue && (
        <Card>
          <CardHeader>
            <CardTitle>Ingresos de los últimos 6 meses</CardTitle>
            <CardDescription>Pagos registrados por mes, con IVA. Solo lo ve el dueño.</CardDescription>
          </CardHeader>
          <CardContent>
            <RevenueChart data={revenue.byMonth} />
          </CardContent>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-3">{operations}</div>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
      <Skeleton className="h-80" />
    </>
  );
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<Skeleton className="h-14 w-72" />}>
        <Greeting />
      </Suspense>
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </>
  );
}
