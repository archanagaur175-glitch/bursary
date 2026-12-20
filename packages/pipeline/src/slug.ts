/**
 * Catalogue slug generation shared by the pipeline run and review publishing.
 *
 * A page title becomes a kebab-case slug; a collision with any existing slug
 * (including a soft-deleted row, because the database unique index still holds
 * it) takes a numeric suffix.
 */
import { sha256Hex } from "./dedupe/canonical.js";

export function slugify(title: string): string {
  const base = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/, "");
  return base.length >= 3 ? base : `award-${sha256Hex(title).slice(0, 8)}`;
}

export function uniqueSlug(title: string, taken: ReadonlySet<string>): string {
  const base = slugify(title);
  if (!taken.has(base)) return base;
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const candidate = `${base.slice(0, 115)}-${suffix}`;
    if (!taken.has(candidate)) return candidate;
  }
  throw new Error(`Could not make a unique slug for ${title}`);
}
