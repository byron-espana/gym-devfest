/**
 * Cuenta los intentos fallidos de login por correo.
 *
 * Se limita por cuenta y no por IP: todo el panel llega a la API desde el
 * servidor de Next.js, así que limitar por IP bloquearía el login de todos.
 * Un atacante puede bloquear temporalmente una cuenta concreta, pero no el panel.
 *
 * Vive en memoria: con varias instancias de la API, cada una lleva su cuenta.
 * Pendiente moverlo a Postgres cuando haya más de una instancia.
 */
export class LoginAttempts {
  private readonly failures = new Map<string, number[]>();

  constructor(
    private readonly maxFailures = 5,
    private readonly windowMs = 15 * 60_000,
    private readonly now: () => number = Date.now,
  ) {}

  isBlocked(email: string): boolean {
    return this.recent(email).length >= this.maxFailures;
  }

  recordFailure(email: string): void {
    this.failures.set(email, [...this.recent(email), this.now()]);
  }

  reset(email: string): void {
    this.failures.delete(email);
  }

  private recent(email: string): number[] {
    const since = this.now() - this.windowMs;
    const recent = (this.failures.get(email) ?? []).filter((time) => time > since);
    if (recent.length === 0) {
      this.failures.delete(email);
    }
    return recent;
  }
}
