/**
 * A fixed-window rate limiter backed by one Postgres row per scope and bucket.
 *
 * The upsert increments the counter and overwrites an expired window in one
 * atomic statement, so concurrent requests and separate server instances share
 * one budget. The clock is injected so the window arithmetic is testable
 * without timers.
 */
import { sql, type SQL } from "drizzle-orm";

export interface LimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimitDatabase {
  execute(query: SQL): Promise<unknown>;
}

/** Turns the stored count and window end into the caller's answer. */
export function limitDecision(
  count: number,
  resetAt: Date,
  limit: number,
  now: number,
): LimitResult {
  const allowed = count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((resetAt.getTime() - now) / 1000)),
  };
}

function resetTime(value: unknown): Date {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  throw new Error("rate limit upsert returned an invalid reset time");
}

export class FixedWindowLimiter {
  constructor(
    readonly scope: string,
    readonly limit: number,
    readonly windowMs: number,
  ) {}

  async check(db: RateLimitDatabase, bucket: string, now = Date.now()): Promise<LimitResult> {
    const at = new Date(now).toISOString();
    const resetAt = new Date(now + this.windowMs).toISOString();
    const rows = (await db.execute(sql`
      insert into "rate_limits" ("scope", "bucket", "count", "reset_at")
      values (${this.scope}, ${bucket}, 1, ${resetAt}::timestamptz)
      on conflict ("scope", "bucket") do update
      set "count" = case
            when "rate_limits"."reset_at" <= ${at}::timestamptz then 1
            else "rate_limits"."count" + 1
          end,
          "reset_at" = case
            when "rate_limits"."reset_at" <= ${at}::timestamptz then ${resetAt}::timestamptz
            else "rate_limits"."reset_at"
          end
      returning "count", "reset_at"
    `)) as Array<{ count?: unknown; reset_at?: unknown }>;

    const row = rows[0];
    if (!row) throw new Error("rate limit upsert returned no row");
    const count = Number(row.count);
    if (!Number.isFinite(count)) throw new Error("rate limit upsert returned an invalid count");
    return limitDecision(count, resetTime(row.reset_at), this.limit, now);
  }
}
