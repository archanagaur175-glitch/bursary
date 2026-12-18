import { serverDatabase } from "../db/server";

import { FixedWindowLimiter, type LimitResult } from "./rate-limit";

/** Shared route-handler and server-action budgets, per account or per IP. */
export const API_LIMIT = new FixedWindowLimiter("api", 120, 60_000);
export const ACTION_LIMIT = new FixedWindowLimiter("action", 60, 60_000);
export const AUTH_LIMIT = new FixedWindowLimiter("auth", 30, 60_000);

export const ACTION_TOO_MANY = "Too many changes in a short time. Wait a moment and try again.";

/**
 * Spends one request from a shared budget, or returns null when the store
 * cannot answer. Names only the error so a driver message is never logged.
 */
export async function checkSharedLimit(
  limiter: FixedWindowLimiter,
  bucket: string,
): Promise<LimitResult | null> {
  try {
    return await limiter.check(serverDatabase(), bucket);
  } catch (error) {
    console.error("rate limit check failed:", error instanceof Error ? error.name : "unknown");
    return null;
  }
}

/** Server-action budget outcome, keeping the store failure distinct. */
export async function actionBudget(userId: string): Promise<"ok" | "limited" | "unavailable"> {
  const limit = await checkSharedLimit(ACTION_LIMIT, userId);
  if (!limit) return "unavailable";
  return limit.allowed ? "ok" : "limited";
}

/** A forwarded client address, or a shared local bucket when there is none. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}
