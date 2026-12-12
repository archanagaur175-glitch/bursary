import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/src/auth/server";

/**
 * Every Better Auth endpoint (`/api/auth/sign-up/email`, `get-session`, …).
 * The handler receives a function so the auth instance stays lazy: a build can
 * import this module without a database, and the first request creates it.
 */
export const { GET, POST } = toNextJsHandler((request) => getAuth().handler(request));
