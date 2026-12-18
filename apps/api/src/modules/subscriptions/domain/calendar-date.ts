/**
 * Fechas de calendario como texto "AAAA-MM-DD", sin hora ni zona horaria.
 * Los periodos de una suscripción son días completos del negocio: evita
 * errores de un día por convertir entre UTC y la hora de Ecuador.
 */
export type CalendarDate = string;

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isCalendarDate(value: string): value is CalendarDate {
  const match = PATTERN.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  if (year < 2000 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/**
 * Suma meses. Si el día no existe en el mes destino (31 de febrero), usa el último día del mes.
 * Con `anchorDay`, el resultado usa ese día en lugar del de `date`: así un cobro del 31
 * que pasó al 28 de febrero vuelve al 31 en marzo.
 */
export function addMonths(date: CalendarDate, months: number, anchorDay?: number): CalendarDate {
  const [year, month, dateDay] = date.split('-').map(Number);
  const day = anchorDay ?? dateDay;
  const targetMonthIndex = month - 1 + months;
  const lastDay = new Date(Date.UTC(year, targetMonthIndex + 1, 0)).getUTCDate();
  const result = new Date(Date.UTC(year, targetMonthIndex, Math.min(day, lastDay)));
  return result.toISOString().slice(0, 10);
}

/** La fecha de hoy en la zona horaria del negocio. */
export function todayIn(timeZone: string, now: Date = new Date()): CalendarDate {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Días de `from` a `to` (negativo si `to` es anterior). */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "2027-01-16" → "16 ene 2027", para los mensajes que lee la persona. */
export function formatCalendarDate(date: CalendarDate): string {
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}
