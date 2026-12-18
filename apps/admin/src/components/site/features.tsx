import { Dumbbell, HeartPulse, ShowerHead, Users } from "lucide-react";
import { SectionTitle } from "./section-title";

const features = [
  {
    icon: Dumbbell,
    title: "Sala de máquinas",
    text: "Peso libre, racks, máquinas guiadas y zona de cardio. Equipo nuevo y mantenido cada semana.",
  },
  {
    icon: Users,
    title: "Clases grupales",
    text: "Funcional, spinning, HIIT, yoga y box fit. Grupos pequeños para que el coach te corrija.",
  },
  {
    icon: HeartPulse,
    title: "Coaches de planta",
    text: "Te arman una rutina al entrar y la ajustan cada mes. Sin costo extra.",
  },
  {
    icon: ShowerHead,
    title: "Duchas y casilleros",
    text: "Vienes desde el trabajo o te vas directo a la oficina. Trae tu candado.",
  },
];

export function Features() {
  return (
    <section className="mx-auto max-w-6xl px-5 py-24">
      <SectionTitle kicker="El gimnasio" title="Todo lo que necesitas, nada que te sobre." />
      <ul className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, text }) => (
          <li key={title} className="bg-ink p-7">
            <Icon className="size-7 text-volt" aria-hidden="true" strokeWidth={1.75} />
            <h3 className="mt-6 font-display text-xl font-extrabold uppercase [font-stretch:85%]">{title}</h3>
            <p className="mt-2 leading-relaxed text-mute">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
