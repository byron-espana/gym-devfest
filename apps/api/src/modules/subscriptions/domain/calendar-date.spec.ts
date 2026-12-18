import { addMonths, isCalendarDate, todayIn } from './calendar-date.js';

describe('addMonths', () => {
  it('suma meses a una fecha', () => {
    expect(addMonths('2026-01-15', 1)).toBe('2026-02-15');
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
  });

  it('si el día no existe en el mes destino, usa el último día del mes', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-08-31', 1)).toBe('2026-09-30');
  });

  it('con un día ancla, vuelve a ese día cuando el mes lo tiene', () => {
    expect(addMonths('2027-02-28', 1, 31)).toBe('2027-03-31');
    expect(addMonths('2027-02-28', 2, 31)).toBe('2027-04-30');
  });

  it('suma un año completo', () => {
    expect(addMonths('2026-12-19', 12)).toBe('2027-12-19');
  });
});

describe('todayIn', () => {
  it('usa la fecha de la zona horaria del negocio, no la UTC', () => {
    // 19 dic 2026, 02:00 UTC = 18 dic 2026, 21:00 en Ecuador.
    expect(todayIn('America/Guayaquil', new Date('2026-12-19T02:00:00Z'))).toBe('2026-12-18');
  });
});

describe('isCalendarDate', () => {
  it('valida fechas reales con formato AAAA-MM-DD', () => {
    expect(isCalendarDate('2026-02-28')).toBe(true);
    expect(isCalendarDate('2026-02-30')).toBe(false);
    expect(isCalendarDate('19/12/2026')).toBe(false);
  });

  it('rechaza años fuera de un rango razonable', () => {
    expect(isCalendarDate('0001-01-01')).toBe(false);
    expect(isCalendarDate('9999-12-31')).toBe(false);
  });
});
