const TIME_ZONE = "America/Guayaquil";

/**
 * Meses escritos a mano, no con Intl: sus abreviaturas cambian entre Node y cada navegador
 * ("sept." en Node, "sep" en Safari) y un texto distinto rompe la hidratación de React.
 */
export const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Fecha y hora (timestamp) → "16 dic 2026", en la zona horaria del negocio. */
export function formatDate(value: string | Date) {
  return formatCalendarDate(calendarDateIn(new Date(value), TIME_ZONE));
}

/** "+593991234567" → "+593 99 123 4567": con el código de país, para que se vea que es de Ecuador. */
export function formatPhone(phone: string) {
  const match = /^\+593(\d{2})(\d{3})(\d{4})$/.exec(phone);
  return match ? `+593 ${match[1]} ${match[2]} ${match[3]}` : phone;
}

/** "+593991234567" → "99 123 4567": lo que va después del +593 fijo del formulario. */
export function nationalPhone(phone: string) {
  const match = /^\+593(\d{2})(\d{3})(\d{4})$/.exec(phone);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : phone;
}

/** "2026-12-19" (fecha de calendario, sin hora) → "19 dic 2026". */
export function formatCalendarDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Días entre hoy y una fecha de calendario. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** Hoy en la zona horaria del negocio, como "AAAA-MM-DD". */
export function todayIn(timeZone: string) {
  return calendarDateIn(new Date(), timeZone);
}

/** Un instante → "AAAA-MM-DD" en la zona horaria dada. Solo números: igual en todo motor. */
function calendarDateIn(instant: Date, timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/**
 * Día anterior a una fecha de calendario. El próximo cobro y `endsOn` son el primer día
 * sin periodo pagado; el último día al día es el anterior ("al día hasta el 19 ene").
 */
export function dayBefore(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}
