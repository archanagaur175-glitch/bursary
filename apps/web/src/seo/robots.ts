/**
 * `robots.txt` as a pure object so the rules can be tested without a server.
 *
 * The catalogue and its detail pages are public; everything that needs an
 * account or returns JSON is not. The private pages also carry `noindex` in
 * their own metadata, because a crawler that reaches one through a link must
 * not index it even if it ignores this file.
 */
import type { MetadataRoute } from "next";

export const PRIVATE_PATHS = [
  "/api/",
  "/onboarding",
  "/matches",
  "/tracker",
  "/filters",
  "/sign-in",
] as const;

export function buildRobots(origin: string): MetadataRoute.Robots {
  const base = origin.replace(/\/+$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [...PRIVATE_PATHS],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
