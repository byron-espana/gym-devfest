import { SectionTitle } from "./section-title";

type Session = [time: string, name: string];

/** Horario de clases grupales: 22 a la semana (lo que dice el inicio). */
const week: { day: string; short: string; sessions: Session[] }[] = [
  { day: "Lunes", short: "Lun", sessions: [["06:00", "Funcional"], ["07:00", "Spinning"], ["18:00", "HIIT"], ["19:00", "Yoga"]] },
  { day: "Martes", short: "Mar", sessions: [["06:00", "Spinning"], ["12:30", "Box fit"], ["18:00", "Funcional"], ["19:00", "Movilidad"]] },
  { day: "Miércoles", short: "Mié", sessions: [["06:00", "Funcional"], ["07:00", "Spinning"], ["18:00", "HIIT"], ["19:00", "Yoga"]] },
  { day: "Jueves", short: "Jue", sessions: [["06:00", "Spinning"], ["12:30", "Box fit"], ["18:00", "Funcional"], ["19:00", "Movilidad"]] },
  { day: "Viernes", short: "Vie", sessions: [["06:00", "Funcional"], ["07:00", "Spinning"], ["18:00", "Box fit"]] },
  { day: "Sábado", short: "Sáb", sessions: [["08:00", "Funcional"], ["09:00", "Spinning"], ["10:00", "Yoga"]] },
];

export function Schedule() {
  return (
    <section id="clases" className="mx-auto max-w-6xl px-5 py-24">
      <SectionTitle kicker="Clases grupales" title="Una clase para cada día.">
        La descripción de cada plan dice si incluye clases. Llega 10 minutos antes: los cupos son por orden de llegada.
      </SectionTitle>
      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {week.map(({ day, short, sessions }) => (
          <div key={day} className="rounded-2xl border border-line p-4">
            <h3 className="font-display text-lg font-black uppercase [font-stretch:80%]">
              <abbr title={day} className="no-underline lg:inline hidden">
                {short}
              </abbr>
              <span className="lg:hidden">{day}</span>
            </h3>
            <ul className="mt-3 space-y-2">
              {sessions.map(([time, name]) => (
                <li key={time} className="rounded-lg bg-coal px-3 py-2">
                  <span className="block text-xs tabular-nums text-mute">{time}</span>
                  <span className="font-medium">{name}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
