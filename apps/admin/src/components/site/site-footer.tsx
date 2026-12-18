import Link from "next/link";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm text-mute md:flex-row md:items-center md:justify-between">
        <Logo />
        <p>
          Sitio de demostración. El gimnasio, la dirección y el
          correo son ficticios.
        </p>
        <p className="shrink-0">
          Planes y precios desde Mensualia ·{" "}
          <Link href="/login" className="underline-offset-4 hover:text-bone hover:underline">
            Acceso del personal
          </Link>
        </p>
      </div>
    </footer>
  );
}
