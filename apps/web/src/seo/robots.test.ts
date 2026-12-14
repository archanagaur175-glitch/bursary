import { describe, expect, it } from "vitest";

import { buildRobots, PRIVATE_PATHS } from "./robots";

describe("robots.txt", () => {
  it("allows the public catalogue and points at the sitemap", () => {
    expect(buildRobots("https://bursary.example")).toEqual({
      rules: [
        {
          userAgent: "*",
          allow: "/",
          disallow: [...PRIVATE_PATHS],
        },
      ],
      sitemap: "https://bursary.example/sitemap.xml",
    });
  });

  it("keeps every account-only surface out of the crawl", () => {
    expect([...PRIVATE_PATHS].sort()).toEqual(
      ["/api/", "/filters", "/matches", "/onboarding", "/sign-in", "/tracker"].sort(),
    );
  });

  it("tolerates a trailing slash on the configured origin", () => {
    expect(buildRobots("https://bursary.example/").sitemap).toBe(
      "https://bursary.example/sitemap.xml",
    );
  });
});
