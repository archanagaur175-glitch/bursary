/**
 * The rows a sitemap may list: every record the detail page renders, and no
 * soft-deleted one. `last_verified_at` is a date column, so it arrives as
 * `YYYY-MM-DD` and is turned into a `Date` by the builder.
 */
import { isNull } from "drizzle-orm";

import { scholarships } from "@bursary/db";

import type { ServerDatabase } from "../db/server";

import type { SitemapRecord } from "./sitemap";

export async function loadSitemapRecords(db: ServerDatabase): Promise<SitemapRecord[]> {
  return db
    .select({ slug: scholarships.slug, lastVerifiedAt: scholarships.last_verified_at })
    .from(scholarships)
    .where(isNull(scholarships.deleted_at))
    .orderBy(scholarships.slug);
}
