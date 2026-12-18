"use client";

import { useRouter } from "next/navigation";
import { TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

/**
 * Fila de tabla que abre `href` al hacer clic en cualquier parte.
 * No usa el truco del enlace estirado (position: relative en <tr>): Safari no lo respeta
 * y todas las filas terminaban abriendo la misma. El enlace real sigue dentro de la fila
 * para teclado, lectores de pantalla y "abrir en otra pestaña".
 */
export function LinkRow({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <TableRow
      className={cn("cursor-pointer", className)}
      onClick={(event) => {
        // Clics en el propio enlace los maneja el navegador.
        if ((event.target as HTMLElement).closest("a, button")) return;
        if (event.metaKey || event.ctrlKey) {
          window.open(href, "_blank", "noopener"); // Cmd/Ctrl+clic: otra pestaña, como un enlace
          return;
        }
        if (window.getSelection()?.toString()) return; // estaba seleccionando texto
        router.push(href);
      }}
    >
      {children}
    </TableRow>
  );
}
