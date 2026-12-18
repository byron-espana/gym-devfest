import { SectionTitle } from "./section-title";

const steps = [
  {
    title: "Ven a recepción",
    text: "Trae tu cédula o pasaporte. Te atendemos en el horario del gimnasio.",
  },
  {
    title: "Elige tu plan",
    text: "Te explicamos cada plan y registramos tus datos y tu WhatsApp.",
  },
  {
    title: "Paga y entrena",
    text: "En efectivo o por transferencia. Quedas al día desde ese momento y entrenas hoy mismo.",
  },
];

/** Cómo se inscribe hoy una persona: en persona, en recepción. */
export function Join() {
  return (
    <section id="inscripcion" className="border-y border-line bg-coal">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <SectionTitle kicker="Inscripción" title="Inscríbete en tres pasos." />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-line bg-ink p-7">
              <span className="font-display text-6xl font-black text-volt [font-stretch:75%]">{index + 1}</span>
              <h3 className="mt-4 font-display text-2xl font-black uppercase [font-stretch:80%]">{step.title}</h3>
              <p className="mt-2 leading-relaxed text-mute">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
