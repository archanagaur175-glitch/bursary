/**
 * Canonical URL and fingerprint identity for dedupe.
 *
 * Two pages that serve the same award may differ only in tracking parameters,
 * a hash fragment, host case or a trailing slash. Canonicalising those first
 * keeps the fingerprint comparison meaningful.
 */
import { createHash } from "node:crypto";

const TRACKING_PARAM = /^(utm_[a-z]+|gclid|fbclid|mc_cid|mc_eid|ref|source|referrer)$/i;

/** Return a stable https URL, or null when the input is not a URL. */
export function canonicalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }

  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  url.protocol = "https:";
  if (url.port === "80" || url.port === "443") url.port = "";

  for (const key of [...url.searchParams.keys()]) {
    if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();

  const path = url.pathname.replace(/\/+$/, "");
  url.pathname = path === "" ? "/" : path;

  return url.toString();
}

/** Lower-case, strip diacritics and punctuation, collapse whitespace. */
export function normalizeFingerprintText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export interface FingerprintInput {
  title: string;
  provider_name: string;
  provider_country: string;
}

/** Stable fingerprint over the award's identity, not its page wording. */
export function fingerprintOf(input: FingerprintInput): string {
  return normalizeFingerprintText(
    `${input.title}|${input.provider_name}|${input.provider_country}`,
  );
}

export function fingerprintHash(input: FingerprintInput): string {
  return sha256Hex(fingerprintOf(input));
}
