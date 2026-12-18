const words = ["Fuerza", "Funcional", "Spinning", "HIIT", "Yoga", "Cardio", "Movilidad", "Box fit"];

/** Franja verde con las disciplinas, en movimiento. Se detiene si la persona prefiere menos animación. */
export function Marquee() {
  const row = [...words, ...words];
  return (
    <div className="overflow-hidden border-y border-ink bg-volt py-3 text-ink" aria-hidden="true">
      <div className="flex w-max animate-marquee gap-8 whitespace-nowrap">
        {row.map((word, index) => (
          <span key={index} className="flex items-center gap-8 font-display text-xl font-black uppercase [font-stretch:80%]">
            {word}
            <span className="size-2 rotate-45 bg-ink" />
          </span>
        ))}
      </div>
    </div>
  );
}
