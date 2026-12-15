import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/src/auth/server";
import { jsonRateLimited } from "@/src/http/json";
import { AUTH_LIMIT, clientKey } from "@/src/http/limiters";

/**
 * Every Better Auth endpoint (`/api/auth/sign-up/email`, `get-session`, …).
 * The handler receives a function so the auth instance stays lazy: a build can
 * import this module without a database, and the first request creates it.
 *
 * Writes are budgeted per client address so password guessing and repeated
 * sign-up attempts are slowed. A shared store would be needed to hold the
 * budget across instances; this process is the one that answers.
 */
const handlers = toNextJsHandler((request) => getAuth().handler(request));

export const GET = handlers.GET;

export async function POST(request: Request): Promise<Response> {
  const limit = AUTH_LIMIT.check(clientKey(request));
  if (!limit.allowed) return jsonRateLimited(limit.retryAfterSeconds);
  return handlers.POST(request);
}
