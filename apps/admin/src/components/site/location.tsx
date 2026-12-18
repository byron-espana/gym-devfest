import { Clock, MapPin, Mail } from "lucide-react";
import { SectionTitle } from "./section-title";

const hours = [
  ["Lunes a viernes", "05:30 – 22:00"],
  ["Sábado", "07:00 – 14:00"],
  ["Domingo", "08:00 – 12:00"],
];

export function Location() {
  return (
    <section id="ubicacion" className="mx-auto max-w-6xl px-5 py-24">
      <div className="grid gap-12 lg:grid-cols-2">
        <div>
          <SectionTitle kicker="Ubicación" title="Te esperamos en Cuenca." />
          <dl className="mt-10 space-y-8">
            <div className="flex gap-4">
              <MapPin className="mt-1 size-5 shrink-0 text-volt" aria-hidden="true" />
              <div>
                <dt className="font-semibold">Dirección</dt>
                <dd className="mt-1 text-mute">Calle del Commit 1-19 y Pasaje Deploy, Cuenca, Ecuador</dd>
              </div>
            </div>
            <div className="flex gap-4">
              <Clock className="mt-1 size-5 shrink-0 text-volt" aria-hidden="true" />
              <div className="flex-1">
                <dt className="font-semibold">Horario</dt>
                <dd className="mt-2">
                  <table className="w-full max-w-sm text-left">
                    <tbody>
                      {hours.map(([days, time]) => (
                        <tr key={days} className="border-b border-line last:border-0">
                          <th scope="row" className="py-2 font-normal text-mute">
                            {days}
                          </th>
                          <td className="py-2 text-right tabular-nums">{time}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </dd>
              </div>
            </div>
            <div className="flex gap-4">
              <Mail className="mt-1 size-5 shrink-0 text-volt" aria-hidden="true" />
              <div>
                <dt className="font-semibold">Correo</dt>
                <dd className="mt-1">
                  <a href="mailto:hola@gymdevfest.test" className="text-mute underline-offset-4 hover:text-bone hover:underline">
                    hola@gymdevfest.test
                  </a>
                </dd>
              </div>
            </div>
          </dl>
        </div>
        <MapSketch />
      </div>
    </section>
  );
}

/** Un mapa dibujado, no un mapa real: la dirección es ficticia. */
function MapSketch() {
  return (
    <div className="relative min-h-80 overflow-hidden rounded-2xl border border-line bg-coal" aria-hidden="true">
      <svg viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <g stroke="#2a2a2e" strokeWidth="14" fill="none" strokeLinecap="round">
          <path d="M-20 90 L500 60" />
          <path d="M-20 250 L500 290" />
          <path d="M120 -20 L160 380" />
          <path d="M340 -20 L300 380" />
        </g>
        <g stroke="#1f1f23" strokeWidth="6" fill="none">
          <path d="M-20 170 L500 175" />
          <path d="M230 -20 L235 380" />
        </g>
        <path d="M-20 330 C 120 300, 200 360, 500 320" stroke="#1d3a4a" strokeWidth="18" fill="none" opacity="0.8" />
        <g fill="#f4f3ee" opacity="0.45" fontSize="11" fontFamily="var(--font-body)">
          <text x="70" y="80">Calle del Commit</text>
          <text x="248" y="198">Pasaje Deploy</text>
          <text x="80" y="300">Río Tomebamba</text>
        </g>
      </svg>
      <div className="absolute left-1/2 top-[48%] flex -translate-x-1/2 -translate-y-full flex-col items-center">
        <span className="rounded-full bg-volt px-3 py-1 text-xs font-bold uppercase text-ink">Gym DevFest</span>
        <span className="h-5 w-0.5 bg-volt" />
        <span className="size-3 rounded-full border-2 border-ink bg-volt ring-4 ring-volt/25" />
      </div>
    </div>
  );
}
