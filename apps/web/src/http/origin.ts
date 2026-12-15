/**
 * Same-origin checks for the JSON API.
 *
 * The session cookie is SameSite, but a same-site page can still issue a
 * cross-origin fetch if the browser allows it, and a JSON route has no form
 * token. Every mutating API request must name this site's origin.
 */
import { siteUrl } from "../site";

function normalise(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  const actual = normalise(origin);
  if (!actual) return false;

  const allowed = new Set<string>();
  const site = normalise(siteUrl());
  if (site) allowed.add(site);

  const requestOrigin = normalise(request.url);
  if (requestOrigin) allowed.add(requestOrigin);

  return allowed.has(actual);
}
