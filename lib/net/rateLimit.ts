export const MAX_MESSAGES_PER_SECOND = 20;

/** Ventana fija de 1 s por jugador. `allow()` devuelve false si se excede el límite. */
export class RateLimiter {
  private windowStart = 0;
  private count = 0;
  private readonly limit: number;

  constructor(limit = MAX_MESSAGES_PER_SECOND) {
    this.limit = limit;
  }

  allow(now = Date.now()): boolean {
    if (now - this.windowStart >= 1000) {
      this.windowStart = now;
      this.count = 0;
    }
    this.count += 1;
    return this.count <= this.limit;
  }
}
