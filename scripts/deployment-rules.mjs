/**
 * Deployment rules shared by `apps/web/next.config.ts` (the HSTS header) and
 * `scripts/deploy-check.mjs` (the environment check).
 *
 * Plain JavaScript on purpose: a Node script has to import it without a build
 * step (D003), and the Next config can import the same file. A blank
 * `BETTER_AUTH_SECRET` is fine for a clone — Better Auth derives a per-process
 * one and signs users out on restart — but a deployment that skipped it would
 * silently sign everyone out, so the check names it.
 *
 * `HSTS_PRELOAD` is an explicit opt-in because the preload list is effectively
 * irreversible: a domain should only be submitted once it is permanently HTTPS
 * (D054). No value is ever echoed, so a secret cannot leak into a log.
 *
 * @typedef {Record<string, string | undefined>} Env
 */

const ORIGIN_FALLBACK = "http://localhost:3000";

export const HSTS_MAX_AGE = "max-age=63072000; includeSubDomains";
export const MIN_SECRET_LENGTH = 32;

/**
 * @param {string | undefined} value
 * @returns {string | null}
 */
function trimmed(value) {
  const raw = value?.trim();
  return raw ? raw : null;
}

/**
 * @param {string | undefined} value
 * @returns {URL | null}
 */
function parseOrigin(value) {
  const raw = trimmed(value);
  if (raw === null) return null;
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

/**
 * The origin a deployment serves from, or `null` when it is unset or malformed.
 * @param {Env} env
 * @returns {string | null}
 */
export function deploymentOrigin(env) {
  return parseOrigin(env.NEXT_PUBLIC_SITE_URL)?.origin ?? null;
}

/**
 * True only for an explicit preload opt-in on an HTTPS origin.
 * @param {Env} env
 * @returns {boolean}
 */
export function hstsPreloadEnabled(env) {
  if (trimmed(env.HSTS_PRELOAD)?.toLowerCase() !== "true") return false;
  return deploymentOrigin(env)?.startsWith("https://") ?? false;
}

/**
 * The `Strict-Transport-Security` value this build should send.
 * @param {Env} env
 * @returns {string}
 */
export function hstsValue(env) {
  return hstsPreloadEnabled(env) ? `${HSTS_MAX_AGE}; preload` : HSTS_MAX_AGE;
}

/**
 * Human-readable problems with a deployment's environment. Empty means the
 * required values are present; optional mail credentials must be set together.
 * @param {Env} env
 * @returns {string[]}
 */
export function deploymentProblems(env) {
  /** @type {string[]} */
  const problems = [];

  const database = trimmed(env.DATABASE_URL);
  if (database === null) {
    problems.push("DATABASE_URL is not set");
  } else if (!/^postgres(?:ql)?:\/\//i.test(database)) {
    problems.push("DATABASE_URL is not a postgres:// connection string");
  }

  const secret = trimmed(env.BETTER_AUTH_SECRET);
  if (secret === null) {
    problems.push("BETTER_AUTH_SECRET is not set (sessions would not survive a restart)");
  } else if (secret.length < MIN_SECRET_LENGTH) {
    problems.push(`BETTER_AUTH_SECRET is shorter than ${MIN_SECRET_LENGTH} characters`);
  }

  const raw = trimmed(env.NEXT_PUBLIC_SITE_URL);
  const origin = parseOrigin(raw ?? undefined);
  if (raw === null) {
    problems.push(
      `NEXT_PUBLIC_SITE_URL is not set (shared links would point at ${ORIGIN_FALLBACK})`,
    );
  } else if (origin === null) {
    problems.push("NEXT_PUBLIC_SITE_URL is not a valid URL");
  } else if (origin.origin !== raw && `${origin.origin}/` !== raw) {
    problems.push("NEXT_PUBLIC_SITE_URL must be an origin only (no path, query or fragment)");
  } else if (origin.protocol !== "https:") {
    problems.push("NEXT_PUBLIC_SITE_URL must be https in a deployment");
  }

  const preload = trimmed(env.HSTS_PRELOAD)?.toLowerCase();
  if (preload !== undefined && preload !== "true" && preload !== "false") {
    problems.push("HSTS_PRELOAD must be true or false");
  } else if (preload === "true" && !hstsPreloadEnabled(env)) {
    problems.push("HSTS_PRELOAD=true needs an https NEXT_PUBLIC_SITE_URL, or the header omits preload");
  }

  const resend = trimmed(env.RESEND_API_KEY) !== null;
  const mailFrom = trimmed(env.MAIL_FROM) !== null;
  if (resend !== mailFrom) {
    problems.push("RESEND_API_KEY and MAIL_FROM must be set together or left both blank");
  }

  return problems;
}
