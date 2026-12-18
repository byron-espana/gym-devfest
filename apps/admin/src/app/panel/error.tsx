"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Si la API falla, la persona sigue dentro del panel y puede reintentar. */
export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <AlertTriangle />
        </EmptyMedia>
        <EmptyTitle>No pudimos cargar esta página</EmptyTitle>
        <EmptyDescription>
          Puede ser un problema momentáneo de conexión. Si sigue pasando, avisa al equipo técnico.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" onClick={reset}>
          <RotateCw />
          Reintentar
        </Button>
      </EmptyContent>
    </Empty>
  );
}
