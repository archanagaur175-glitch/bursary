/**
 * The public origin used for canonical links, OG URLs and JSON-LD.
 *
 * Deployment sets `NEXT_PUBLIC_SITE_URL`; the localhost fallback keeps builds,
 * tests and a fresh clone working without configuration. A malformed value
 * falls back instead of failing the build.
 */
const FALLBACK_ORIGIN = "http://localhost:3000";

export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return FALLBACK_ORIGIN;
  try {
    return new URL(raw).origin;
  } catch {
    return FALLBACK_ORIGIN;
  }
}
