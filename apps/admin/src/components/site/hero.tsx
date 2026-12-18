import { ArrowDown } from "lucide-react";
import { Plate } from "./plate";

const facts = [
  { value: "5:30", label: "abrimos de lunes a viernes" },
  { value: "22", label: "clases grupales por semana" },
  { value: "600 m²", label: "de sala de máquinas" },
];

export function Hero() {
  return (
    <section id="inicio" className="relative overflow-hidden">
      {/* Retícula tenue de fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#f4f3ee_1px,transparent_1px),linear-gradient(90deg,#f4f3ee_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_70%)]"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 md:pt-20 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-line px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-mute">
            <span className="size-1.5 rounded-full bg-volt" />
            Gimnasio en Cuenca
          </p>
          <h1 className="font-display text-[clamp(3.2rem,9vw,6.75rem)] font-black uppercase leading-[0.86] tracking-tight [font-stretch:75%]">
            Entrena
            <br />
            <span className="text-volt">sin excusas.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-mute">
            Sala de máquinas, clases grupales y coaches que te conocen por tu nombre. Sin contratos largos: eliges
            tu plan y vienes a entrenar.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <a
              href="#planes"
              className="inline-flex items-center gap-2 rounded-full bg-volt px-6 py-3 font-semibold text-ink transition-colors hover:bg-volt-deep"
            >
              Ver planes y precios
              <ArrowDown className="size-4" aria-hidden="true" />
            </a>
            <a
              href="#clases"
              className="inline-flex items-center rounded-full border border-line px-6 py-3 font-semibold transition-colors hover:border-bone"
            >
              Horario de clases
            </a>
          </div>
          <dl className="mt-14 grid max-w-xl grid-cols-3 gap-6 border-t border-line pt-7">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="sr-only">{fact.label}</dt>
                <dd className="font-display text-3xl font-black [font-stretch:80%] sm:text-4xl">{fact.value}</dd>
                <dd className="mt-1 text-sm leading-snug text-mute">{fact.label}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
          <Plate className="w-full drop-shadow-[0_30px_60px_rgba(212,255,58,0.12)]" />
          <p className="absolute -left-2 top-8 rotate-[-8deg] rounded-md bg-bone px-3 py-1.5 font-display text-sm font-black uppercase text-ink [font-stretch:85%] sm:-left-6">
            Sin contratos largos
          </p>
        </div>
      </div>
    </section>
  );
}
