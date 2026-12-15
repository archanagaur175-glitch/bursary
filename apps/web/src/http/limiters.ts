import { FixedWindowLimiter } from "./rate-limit";

/** Route-handler and server-action budgets, per account or per IP. */
export const API_LIMIT = new FixedWindowLimiter(120, 60_000);
export const ACTION_LIMIT = new FixedWindowLimiter(60, 60_000);
export const AUTH_LIMIT = new FixedWindowLimiter(30, 60_000);

export const ACTION_TOO_MANY =
  "Too many changes in a short time. Wait a moment and try again.";

/** A forwarded client address, or a shared local bucket when there is none. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}
