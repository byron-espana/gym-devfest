import Link from "next/link";
import { Users } from "lucide-react";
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
import { formatDate, formatPhone } from "@/lib/format";
import type { Member, Paginated } from "@/lib/types";

export function MembersTable({
  data,
  search,
  label,
}: {
  data: Paginated<Member>;
  search?: string;
  label: string;
}) {
  if (data.total === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Users />
          </EmptyMedia>
          <EmptyTitle>{search ? "Sin resultados" : `Aún no hay ${label}s`}</EmptyTitle>
          <EmptyDescription>
            {search ? `Nada coincide con “${search}”.` : `Crea el primero con el botón “Nuevo ${label}”.`}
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
              <TableHead>Nombre</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead className="hidden md:table-cell">Correo</TableHead>
              <TableHead className="hidden text-right lg:table-cell">Desde</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((member) => (
              <LinkRow key={member.id} href={`/panel/members/${member.id}`}>
                <TableCell className="font-medium">
                  <Link href={`/panel/members/${member.id}`} className="hover:underline underline-offset-4">
                    {member.firstName} {member.lastName}
                  </Link>
                </TableCell>
                <TableCell className="tabular-nums">{member.documentId}</TableCell>
                <TableCell className="tabular-nums">{formatPhone(member.phone)}</TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {member.email}
                </TableCell>
                <TableCell className="hidden text-right text-muted-foreground lg:table-cell">
                  {formatDate(member.createdAt)}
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
        basePath="/panel/members"
        params={{ search }}
      />
    </div>
  );
}
