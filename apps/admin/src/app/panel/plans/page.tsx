import { Suspense } from "react";
import type { Metadata } from "next";
import { ListChecks, Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { PlanCard } from "@/components/plans/plan-card";
import { PlanDialog } from "@/components/plans/plan-dialog";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { getProfile } from "@/lib/profile";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Planes · Mensualia" };

async function Plans() {
  const [plans, profile] = await Promise.all([api<Plan[]>("/plans"), getProfile()]);
  const canEdit = profile.role === "OWNER";

  return (
    <>
      <PageHeader
        title="Planes"
        description={
          canEdit
            ? "Lo que ofreces a tus socios. Los precios incluyen IVA."
            : "Lo que ofrece el negocio. Solo el dueño puede cambiar los planes."
        }
        action={
          canEdit && (
            <PlanDialog
              trigger={
                <Button>
                  <Plus />
                  Nuevo plan
                </Button>
              }
            />
          )
        }
      />
      {plans.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListChecks />
            </EmptyMedia>
            <EmptyTitle>Aún no hay planes</EmptyTitle>
            <EmptyDescription>Crea el primero para empezar a suscribir socios.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} canEdit={canEdit} />
          ))}
        </div>
      )}
    </>
  );
}

function PlansSkeleton() {
  return (
    <>
      <Skeleton className="h-14 w-full" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-52" />
        ))}
      </div>
    </>
  );
}

export default function PlansPage() {
  return (
    <Suspense fallback={<PlansSkeleton />}>
      <Plans />
    </Suspense>
  );
}
