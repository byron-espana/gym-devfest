/** Logo de Gym DevFest: el disco de pesas y el nombre. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0">
        <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" strokeWidth="4" className="text-volt" />
        <circle cx="16" cy="16" r="3.5" className="fill-volt" />
      </svg>
      <span className="whitespace-nowrap font-display text-lg font-black uppercase leading-none tracking-tight [font-stretch:80%]">
        Gym <span className="text-volt">DevFest</span>
      </span>
    </span>
  );
}
