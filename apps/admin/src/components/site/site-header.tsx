import Link from "next/link";
import { Logo } from "./logo";

const links = [
  { href: "#planes", label: "Planes" },
  { href: "#clases", label: "Clases" },
  { href: "#inscripcion", label: "Inscripción" },
  { href: "#ubicacion", label: "Ubicación" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
        <a href="#inicio" aria-label="Gym DevFest, ir al inicio">
          <Logo />
        </a>
        <nav aria-label="Secciones" className="hidden items-center gap-7 text-sm text-mute md:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="transition-colors hover:text-bone">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          {/* El personal del gimnasio entra al panel por aquí. */}
          <Link href="/login" className="whitespace-nowrap rounded-full px-3 py-2 text-sm text-mute transition-colors hover:text-bone">
            Ingresar
          </Link>
          <a
            href="#planes"
            className="hidden whitespace-nowrap rounded-full bg-volt px-4 py-2 min-[400px]:inline-block text-sm font-semibold text-ink transition-colors hover:bg-volt-deep"
          >
            Ver planes
          </a>
        </div>
      </div>
    </header>
  );
}
