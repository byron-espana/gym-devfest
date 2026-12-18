/** Disco de pesas de 20 kg con el nombre del gimnasio: la imagen del inicio, sin fotos. */
export function Plate({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label="Disco de pesas de Gym DevFest" className={className}>
      <defs>
        <path id="plate-text" d="M200,200 m-128,0 a128,128 0 1,1 256,0 a128,128 0 1,1 -256,0" />
        <radialGradient id="plate-shine" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#2a2a2e" />
          <stop offset="100%" stopColor="#111113" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="196" fill="url(#plate-shine)" stroke="#2a2a2e" strokeWidth="2" />
      <circle cx="200" cy="200" r="168" fill="none" stroke="#d4ff3a" strokeWidth="14" />
      <circle cx="200" cy="200" r="150" fill="none" stroke="#2a2a2e" strokeWidth="1.5" strokeDasharray="2 7" />
      <text fill="#f4f3ee" fontSize="21" fontWeight="800" letterSpacing="5" className="font-display uppercase">
        <textPath href="#plate-text">Gym DevFest · Cuenca · Entrena sin excusas ·</textPath>
      </text>
      <circle cx="200" cy="200" r="98" fill="#0b0b0c" stroke="#2a2a2e" strokeWidth="2" />
      <text
        x="200"
        y="215"
        textAnchor="middle"
        fill="#d4ff3a"
        fontSize="52"
        fontWeight="900"
        className="font-display"
      >
        20 KG
      </text>
    </svg>
  );
}
