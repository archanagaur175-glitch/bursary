import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/src/auth/server";
import { LIMIT_UNAVAILABLE, jsonError, jsonRateLimited } from "@/src/http/json";
import { AUTH_LIMIT, checkSharedLimit, clientKey } from "@/src/http/limiters";

/**
 * Every Better Auth endpoint (`/api/auth/sign-up/email`, `get-session`, …).
 * The handler receives a function so the auth instance stays lazy: a build can
 * import this module without a database, and the first request creates it.
 *
 * Writes are budgeted per client address in the shared Postgres counter, so
 * password guessing and repeated sign-up attempts are slowed across instances.
 */
const handlers = toNextJsHandler((request) => getAuth().handler(request));

export const GET = handlers.GET;

export async function POST(request: Request): Promise<Response> {
  const limit = await checkSharedLimit(AUTH_LIMIT, clientKey(request));
  if (!limit) return jsonError(LIMIT_UNAVAILABLE, 500);
  if (!limit.allowed) return jsonRateLimited(limit.retryAfterSeconds);
  return handlers.POST(request);
}
