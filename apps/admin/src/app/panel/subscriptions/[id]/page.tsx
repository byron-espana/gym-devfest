import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarX2, Receipt } from "lucide-react";
import { formatUsd } from "@mensualia/shared";
import { PageHeader } from "@/components/layout/page-header";
import { CancelSubscriptionButton } from "@/components/subscriptions/cancel-subscription-button";
import { RegisterPaymentDialog } from "@/components/subscriptions/register-payment-dialog";
import { ResumeSubscriptionButton } from "@/components/subscriptions/resume-subscription-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { StatusBadge } from "@/components/subscriptions/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api";
import { dayBefore, formatCalendarDate, formatPhone, todayIn } from "@/lib/format";
import { intervalLabel } from "@/lib/plans";
import { getProfile } from "@/lib/profile";
import { PAYMENT_METHOD } from "@/lib/subscriptions";
import type { SubscriptionDetail } from "@/lib/types";

type Params = Promise<{ id: string }>;

async function load(id: string) {
  try {
    return await api<SubscriptionDetail>(`/subscriptions/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums">{children}</dd>
    </div>
  );
}

async function SubscriptionView({ params }: { params: Params }) {
  const { id } = await params;
  const [subscription, profile] = await Promise.all([load(id), getProfile()]);
  const memberName = `${subscription.member.firstName} ${subscription.member.lastName}`;
  const open = subscription.status !== "CANCELED";
  // Cancelada con el periodo vigente: sigue al día hasta endsOn y no acepta pagos.
  const ending = open && subscription.endsOn !== null;
  const isOwner = profile.role === "OWNER";
  const paidUntil =
    subscription.status === "ACTIVE" && subscription.nextBillingDate
      ? formatCalendarDate(dayBefore(subscription.nextBillingDate))
      : null;

  return (
    <>
      <PageHeader
        title={memberName}
        description={`${subscription.plan.name} · ${formatPhone(subscription.member.phone)}`}
        action={
          open && (
            <div className="flex gap-2">
              {isOwner && ending && (
                <ResumeSubscriptionButton id={subscription.id} memberId={subscription.member.id} />
              )}
              {isOwner && !ending && (
                <CancelSubscriptionButton
                  id={subscription.id}
                  memberId={subscription.member.id}
                  memberName={memberName}
                  paidUntil={paidUntil}
                />
              )}
              {!ending && (
                <RegisterPaymentDialog
                  subscription={subscription}
                  today={todayIn(profile.business.timeZone)}
                />
              )}
            </div>
          )
        }
      />
      {ending && subscription.endsOn && (
        <Alert>
          <CalendarX2 />
          <AlertTitle>
            Cancelada: al día hasta el {formatCalendarDate(dayBefore(subscription.endsOn))}
          </AlertTitle>
          <AlertDescription>
            Ese es su último día pagado; después no se renueva.
            {subscription.canceledOn && ` Se canceló el ${formatCalendarDate(subscription.canceledOn)}.`}
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Suscripción</CardTitle>
          <CardAction status={subscription.status} />
        </CardHeader>
        <CardContent>
          <dl className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Detail label="Precio">
              {formatUsd(subscription.priceCents)} {intervalLabel(subscription.intervalMonths)}
            </Detail>
            <Detail label="Base e IVA">
              {formatUsd(subscription.baseCents)} + {formatUsd(subscription.vatCents)}
            </Detail>
            <Detail
              label={
                subscription.status === "CANCELED" ? "Terminó el" : ending ? "Al día hasta el" : "Próximo cobro"
              }
            >
              {subscription.endsOn
                ? formatCalendarDate(ending ? dayBefore(subscription.endsOn) : subscription.endsOn)
                : subscription.nextBillingDate
                  ? formatCalendarDate(subscription.nextBillingDate)
                  : "Al registrar el primer pago"}
            </Detail>
            <Detail label="Socio">
              <Link href={`/panel/members/${subscription.member.id}`} className="underline-offset-4 hover:underline">
                Ver ficha
              </Link>
            </Detail>
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Pagos</CardTitle>
          <CardDescription>Los pagos registrados no se pueden modificar ni borrar.</CardDescription>
        </CardHeader>
        <CardContent>
          {subscription.payments.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Receipt />
                </EmptyMedia>
                <EmptyTitle>Aún no hay pagos</EmptyTitle>
                <EmptyDescription>Con el primer pago, la suscripción queda al día.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Periodo</TableHead>
                    <TableHead className="hidden sm:table-cell">Forma de pago</TableHead>
                    <TableHead className="hidden lg:table-cell">Registró</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subscription.payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>{formatCalendarDate(payment.paidOn)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatCalendarDate(payment.periodStart)} – {formatCalendarDate(payment.periodEnd)}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {PAYMENT_METHOD[payment.method]}
                        {payment.reference && (
                          <span className="block text-xs text-muted-foreground">{payment.reference}</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground lg:table-cell">
                        {payment.registeredBy ?? "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatUsd(payment.amountCents)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function CardAction({ status }: { status: SubscriptionDetail["status"] }) {
  return (
    <div className="col-start-2 row-span-2 row-start-1 self-start justify-self-end">
      <StatusBadge status={status} />
    </div>
  );
}

export default function SubscriptionPage({ params }: { params: Params }) {
  return (
    <>
      <div>
        <Button variant="ghost" size="sm" render={<Link href="/panel/subscriptions" />} nativeButton={false}>
          <ArrowLeft />
          Suscripciones
        </Button>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SubscriptionView params={params} />
      </Suspense>
    </>
  );
}
