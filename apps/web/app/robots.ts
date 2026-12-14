import type { MetadataRoute } from "next";

import { buildRobots } from "@/src/seo/robots";
import { siteUrl } from "@/src/site";

/**
 * Static at build time: the rules name fixed paths, and the sitemap URL follows
 * the same origin as `metadataBase`, so changing `NEXT_PUBLIC_SITE_URL` needs a
 * rebuild (P4-T08).
 */
export default function robots(): MetadataRoute.Robots {
  return buildRobots(siteUrl());
}
