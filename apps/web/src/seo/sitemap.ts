/**
 * The XML sitemap's contents, kept separate from the route that reads them.
 *
 * A sitemap is a claim about which addresses exist and when they changed, so it
 * is built from the same live rows the catalogue renders: a soft-deleted record
 * is not listed, and a record whose provider page was never verified carries no
 * `lastModified` rather than an invented date. The catalogue index is listed
 * once and canonicalises the filtered permutations of the same page.
 */
import type { MetadataRoute } from "next";

export interface SitemapRecord {
  readonly slug: string;
  /** The date the provider page was last checked, or null when unverified. */
  readonly lastVerifiedAt: string | null;
}

/** `null` for an absent or unparseable date: a sitemap must not guess. */
function asDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function buildSitemap(
  records: readonly SitemapRecord[],
  origin: string,
): MetadataRoute.Sitemap {
  const base = origin.replace(/\/+$/, "");
  const verified = records
    .map((record) => asDate(record.lastVerifiedAt))
    .filter((date): date is Date => date !== null);
  const latest =
    verified.length > 0 ? new Date(Math.max(...verified.map((date) => date.getTime()))) : null;

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${base}/`,
      changeFrequency: "daily",
      priority: 1,
      ...(latest ? { lastModified: latest } : {}),
    },
  ];

  for (const record of [...records].sort((left, right) => left.slug.localeCompare(right.slug))) {
    if (!record.slug) continue;
    const lastModified = asDate(record.lastVerifiedAt);
    entries.push({
      url: `${base}/s/${record.slug}`,
      changeFrequency: "weekly",
      priority: 0.8,
      ...(lastModified ? { lastModified } : {}),
    });
  }

  return entries;
}
