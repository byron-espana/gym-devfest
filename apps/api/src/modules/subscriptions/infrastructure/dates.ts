import type { CalendarDate } from '../domain/calendar-date.js';

/** Postgres DATE ↔ "AAAA-MM-DD". Prisma entrega los DATE como medianoche UTC. */
export const toCalendarDate = (value: Date): CalendarDate => value.toISOString().slice(0, 10);
export const toDbDate = (value: CalendarDate): Date => new Date(`${value}T00:00:00.000Z`);

export const addDays = (value: CalendarDate, days: number): CalendarDate => {
  const date = toDbDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return toCalendarDate(date);
};
