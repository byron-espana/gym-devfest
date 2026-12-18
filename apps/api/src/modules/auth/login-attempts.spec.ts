import { LoginAttempts } from './login-attempts.js';

describe('LoginAttempts', () => {
  let now = 0;
  const attempts = () => new LoginAttempts(3, 1_000, () => now);

  beforeEach(() => {
    now = 0;
  });

  it('bloquea la cuenta al llegar al máximo de fallos', () => {
    const tracker = attempts();
    tracker.recordFailure('ana@test');
    tracker.recordFailure('ana@test');
    expect(tracker.isBlocked('ana@test')).toBe(false);
    tracker.recordFailure('ana@test');
    expect(tracker.isBlocked('ana@test')).toBe(true);
  });

  it('no bloquea a otras cuentas', () => {
    const tracker = attempts();
    for (let i = 0; i < 3; i++) tracker.recordFailure('ana@test');
    expect(tracker.isBlocked('luis@test')).toBe(false);
  });

  it('desbloquea cuando pasa la ventana de tiempo', () => {
    const tracker = attempts();
    for (let i = 0; i < 3; i++) tracker.recordFailure('ana@test');
    now = 1_001;
    expect(tracker.isBlocked('ana@test')).toBe(false);
  });

  it('un login exitoso limpia los fallos', () => {
    const tracker = attempts();
    for (let i = 0; i < 2; i++) tracker.recordFailure('ana@test');
    tracker.reset('ana@test');
    tracker.recordFailure('ana@test');
    expect(tracker.isBlocked('ana@test')).toBe(false);
  });
});
