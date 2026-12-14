import type { MetadataRoute } from "next";

import { serverDatabase } from "@/src/db/server";
import { loadSitemapRecords } from "@/src/seo/query";
import { buildSitemap } from "@/src/seo/sitemap";
import { siteUrl } from "@/src/site";

/**
 * Read at request time: the catalogue grows through the pipeline, so a sitemap
 * generated once at build would stop listing new awards. A database failure
 * answers an error rather than a shorter sitemap, because a crawler that reads
 * a partial list would conclude the missing pages were removed.
 */
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return buildSitemap(await loadSitemapRecords(serverDatabase()), siteUrl());
}
