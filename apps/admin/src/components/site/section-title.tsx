export function SectionTitle({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-volt">{kicker}</p>
      <h2 className="mt-3 font-display text-4xl font-black uppercase leading-[0.95] tracking-tight [font-stretch:80%] sm:text-5xl">
        {title}
      </h2>
      {children ? <div className="mt-4 text-lg leading-relaxed text-mute">{children}</div> : null}
    </div>
  );
}
