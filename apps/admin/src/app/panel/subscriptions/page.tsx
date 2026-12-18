import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { SubscriptionsTable } from "@/components/subscriptions/subscriptions-table";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Paginated, SubscriptionSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Suscripciones · Mensualia" };

type SearchParams = Promise<{ status?: string; search?: string; page?: string }>;

const FILTERS = [
  { value: undefined, label: "Todas" },
  { value: "ACTIVE", label: "Al día" },
  { value: "PAST_DUE", label: "Vencidas" },
  { value: "PENDING", label: "Pendientes" },
  { value: "CANCELED", label: "Canceladas" },
] as const;

const VALID = new Set<string>(["ACTIVE", "PAST_DUE", "PENDING", "CANCELED"]);

async function Filters({ searchParams }: { searchParams: SearchParams }) {
  const { status, search } = await searchParams;
  const current = status && VALID.has(status) ? status : undefined;

  return (
    <nav aria-label="Filtrar por estado" className="inline-flex w-fit rounded-lg bg-muted p-1">
      {FILTERS.map((filter) => {
        const query = new URLSearchParams();
        if (filter.value) query.set("status", filter.value);
        if (search) query.set("search", search);
        const active = filter.value === current;
        return (
          <Link
            key={filter.label}
            href={`/panel/subscriptions${query.size ? `?${query}` : ""}`}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
              active && "bg-background text-foreground shadow-sm",
            )}
          >
            {filter.label}
          </Link>
        );
      })}
    </nav>
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const { status, search, page } = await searchParams;
  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const query = new URLSearchParams({ page: String(pageNumber), pageSize: "20" });
  const validStatus = status && VALID.has(status) ? status : undefined;
  if (validStatus) query.set("status", validStatus);
  if (search) query.set("search", search);

  const data = await api<Paginated<SubscriptionSummary>>(`/subscriptions?${query}`);
  return <SubscriptionsTable data={data} params={{ status: validStatus, search }} />;
}

export default function SubscriptionsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Suscripciones"
        description="Quién está al día, quién debe y quién aún no paga el primer periodo."
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Suspense fallback={<Skeleton className="h-9 w-96" />}>
          <Filters searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-8 w-full sm:max-w-xs" />}>
          <SearchInput placeholder="Buscar por socio o WhatsApp" />
        </Suspense>
      </div>
      <Suspense fallback={<TableSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}
