import Link from "next/link";

/** Rutas que no existen fuera del panel. */
export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-medium">No encontramos esta página</h1>
      <Link href="/" className="text-sm underline underline-offset-4">
        Ir al inicio
      </Link>
    </main>
  );
}
