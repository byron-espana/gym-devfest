import { Plus } from "lucide-react";
import { SectionTitle } from "./section-title";

const questions = [
  {
    q: "¿Qué necesito para inscribirme?",
    a: "Tu cédula o pasaporte, un correo y tu número de WhatsApp. Con eso te registramos en recepción.",
  },
  {
    q: "¿Cómo puedo pagar?",
    a: "En recepción, en efectivo o por transferencia. Si pagas por transferencia, trae el número del comprobante.",
  },
  {
    q: "¿Puedo pagar antes de que se venza mi plan?",
    a: "Sí, desde 7 días antes. Tu nuevo periodo empieza cuando termina el que ya pagaste: no pierdes días.",
  },
  {
    q: "¿Y si quiero cancelar?",
    a: "Avísanos en recepción. Sigues entrenando hasta el último día que pagaste y no se renueva.",
  },
];

export function Faq() {
  return (
    <section className="border-t border-line bg-coal">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionTitle kicker="Preguntas" title="Lo que siempre nos preguntan." />
        <div className="divide-y divide-line border-y border-line">
          {questions.map(({ q, a }) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {q}
                <Plus className="size-5 shrink-0 text-volt transition-transform group-open:rotate-45" aria-hidden="true" />
              </summary>
              <p className="mt-3 max-w-xl leading-relaxed text-mute">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
