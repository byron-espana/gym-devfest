import type { Metadata } from "next";
import { Archivo } from "next/font/google";

/** Titulares del sitio público. El texto usa Geist, igual que el panel. */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "Gym DevFest · Gimnasio en Cuenca",
  description:
    "Sala de máquinas, clases grupales y coaches que te conocen por tu nombre. Planes con IVA incluido.",
  // El gimnasio es ficticio: el sitio no debe aparecer en buscadores.
  robots: { index: false, follow: false },
  // El sitio es del gimnasio: usa su ícono. El panel y el login conservan el de Mensualia (app/icon.svg).
  icons: {
    icon: [
      { url: "/site/icon.svg", type: "image/svg+xml" },
      { url: "/site/favicon.ico", sizes: "16x16 32x32 48x48" },
    ],
    apple: "/site/apple-icon.png",
  },
};

/** Sitio público del negocio: no pide sesión. El panel vive en /panel, detrás del login. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <div className={`${archivo.variable} site min-h-dvh bg-ink font-sans text-bone`}>{children}</div>;
}
