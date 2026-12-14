import type { NextConfig } from "next";

/**
 * `next dev` otherwise writes its own `AGENTS.md` into `apps/web` and appends
 * upgrade reminders to tracked files on every run. This repository keeps its
 * agent instructions at the root, so both generators are turned off here.
 */
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  /**
   * The sitemap is generated from the database. It is cheap to serve from a
   * cache and expensive to render on every crawler request, so a CDN holds it
   * for an hour and may keep serving the stale copy for a day while it
   * refreshes. The social card sets its own header in the route because a
   * missing slug must answer 404 without being cached.
   */
  async headers() {
    return [
      {
        source: "/sitemap.xml",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
