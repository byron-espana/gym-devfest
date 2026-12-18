import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Un registro que no existe o es de otro negocio: el mismo mensaje, para no revelar cuál de los dos. */
export default function PanelNotFound() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchX />
        </EmptyMedia>
        <EmptyTitle>No encontramos lo que buscas</EmptyTitle>
        <EmptyDescription>Puede que el enlace esté mal o que el registro ya no exista.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" render={<Link href="/panel" />}>
          Ir al inicio
        </Button>
      </EmptyContent>
    </Empty>
  );
}
