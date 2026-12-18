import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { MembersTable } from "@/components/members/members-table";
import { NewMemberDialog } from "@/components/members/new-member-dialog";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/table-skeleton";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { capitalize, plural } from "@/lib/navigation";
import { getProfile } from "@/lib/profile";
import type { Member, Paginated } from "@/lib/types";

export const metadata: Metadata = { title: "Socios · Mensualia" };

type SearchParams = Promise<{ search?: string; page?: string }>;

async function Header() {
  const { business } = await getProfile();
  const label = business.memberLabel;
  return (
    <PageHeader
      title={plural(capitalize(label))}
      description={`Las personas que pagan una mensualidad en ${business.name}.`}
      action={<NewMemberDialog label={label} />}
    />
  );
}

async function Results({ searchParams }: { searchParams: SearchParams }) {
  const { search, page } = await searchParams;
  const pageNumber = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const query = new URLSearchParams({ page: String(pageNumber), pageSize: "20" });
  if (search) query.set("search", search);
  const [data, profile] = await Promise.all([
    api<Paginated<Member>>(`/members?${query}`),
    getProfile(),
  ]);
  return <MembersTable data={data} search={search} label={profile.business.memberLabel} />;
}

export default function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <Suspense fallback={<Skeleton className="h-14 w-full" />}>
        <Header />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-8 w-full sm:max-w-xs" />}>
        <SearchInput placeholder="Buscar por nombre, documento o WhatsApp" />
      </Suspense>
      <Suspense fallback={<TableSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}
