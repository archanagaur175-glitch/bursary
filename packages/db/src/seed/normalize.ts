import { createHash } from "node:crypto";

/**
 * Canonical identity helpers for seed records.
 *
 * Phase 1 only needs deterministic identities: a canonical URL for the source
 * page and a fingerprint over the award's identity. The dedupe stage (P1-T12)
 * builds on the same functions, so they live here and stay pure.
 */
export function normalizeUrl(raw: string): string {
  const url = new URL(raw);
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  url.protocol = "https:";

  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_[a-z]+|gclid|fbclid|ref|source)$/i.test(key)) url.searchParams.delete(key);
  }

  const path = url.pathname.replace(/\/+$/, "");
  url.pathname = path === "" ? "/" : path;

  return url.toString();
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function canonicalHash(sourceUrl: string): string {
  return sha256Hex(normalizeUrl(sourceUrl));
}

export function normalizeForFingerprint(value: string): string {
  return value
    .replace(/[ıİ]/g, "i")
    .replace(/[şŞ]/g, "s")
    .replace(/[ğĞ]/g, "g")
    .replace(/[çÇ]/g, "c")
    .replace(/[öÖ]/g, "o")
    .replace(/[üÜ]/g, "u")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function fingerprintOf(input: {
  title: string;
  provider_name: string;
  provider_country: string;
}): string {
  return normalizeForFingerprint(
    `${input.title}|${input.provider_name}|${input.provider_country}`,
  );
}
