import type { NextConfig } from "next";

import { hstsValue } from "../../scripts/deployment-rules.mjs";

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
  /**
   * Security headers for every route. The Content-Security-Policy is issued
   * per request in proxy.ts because it carries a nonce; these headers do not
   * depend on the request and stay static.
   */
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          {
            key: "Strict-Transport-Security",
            // `preload` is an explicit opt-in on a permanent HTTPS origin (D054);
            // the list is effectively irreversible once a browser has shipped it.
            value: hstsValue(process.env),
          },
        ],
      },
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
