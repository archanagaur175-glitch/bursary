/**
 * A tiny in-process fixed-window rate limiter.
 *
 * A single deployment instance needs only a bounded map; a multi-instance
 * deployment needs a shared store, which no dependency here provides. The
 * clock is injected so the window arithmetic is testable without timers.
 */
export interface LimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

interface Window {
  count: number;
  resetAt: number;
}

export class FixedWindowLimiter {
  private readonly hits = new Map<string, Window>();

  constructor(
    readonly limit: number,
    readonly windowMs: number,
    private readonly maxKeys = 5000,
  ) {}

  check(key: string, now = Date.now()): LimitResult {
    this.prune(now);
    const current = this.hits.get(key);

    if (!current || current.resetAt <= now) {
      this.hits.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, remaining: this.limit - 1, retryAfterSeconds: 0 };
    }

    if (current.count >= this.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
      };
    }

    current.count += 1;
    return { allowed: true, remaining: this.limit - current.count, retryAfterSeconds: 0 };
  }

  reset(): void {
    this.hits.clear();
  }

  /** Expired keys are dropped before the map grows past its cap. */
  private prune(now: number): void {
    if (this.hits.size < this.maxKeys) return;
    for (const [key, window] of this.hits) {
      if (window.resetAt <= now) this.hits.delete(key);
    }
    while (this.hits.size >= this.maxKeys) {
      const oldest = this.hits.keys().next().value;
      if (oldest === undefined) break;
      this.hits.delete(oldest);
    }
  }
}
