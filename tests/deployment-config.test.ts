import { describe, expect, it } from "vitest";

import nextConfig from "../apps/web/next.config";
import {
  HSTS_MAX_AGE,
  MIN_SECRET_LENGTH,
  deploymentOrigin,
  deploymentProblems,
  hstsPreloadEnabled,
  hstsValue,
} from "../scripts/deployment-rules.mjs";

const SECRET = "a".repeat(MIN_SECRET_LENGTH);

const valid = {
  DATABASE_URL: "postgres://localhost:5432/bursary",
  BETTER_AUTH_SECRET: SECRET,
  NEXT_PUBLIC_SITE_URL: "https://bursary.example",
};

describe("deployment env checks", () => {
  it("accepts a complete deployment", () => {
    expect(deploymentProblems(valid)).toEqual([]);
  });

  it("names a missing database, secret and origin", () => {
    const problems = deploymentProblems({});
    expect(problems).toHaveLength(3);
    expect(problems.join("\n")).toContain("DATABASE_URL");
    expect(problems.join("\n")).toContain("BETTER_AUTH_SECRET");
    expect(problems.join("\n")).toContain("NEXT_PUBLIC_SITE_URL");
  });

  it("refuses a non-postgres database url", () => {
    expect(deploymentProblems({ ...valid, DATABASE_URL: "mysql://host/db" })).toEqual([
      "DATABASE_URL is not a postgres:// connection string",
    ]);
  });

  it("requires a secret of at least 32 characters and never echoes it", () => {
    const short = "s".repeat(MIN_SECRET_LENGTH - 1);
    const problems = deploymentProblems({ ...valid, BETTER_AUTH_SECRET: short });
    expect(problems).toEqual([`BETTER_AUTH_SECRET is shorter than ${MIN_SECRET_LENGTH} characters`]);
    expect(problems.join("\n")).not.toContain(short);
  });

  it("requires an https origin without a path", () => {
    expect(deploymentProblems({ ...valid, NEXT_PUBLIC_SITE_URL: "http://bursary.example" })).toEqual([
      "NEXT_PUBLIC_SITE_URL must be https in a deployment",
    ]);
    expect(
      deploymentProblems({ ...valid, NEXT_PUBLIC_SITE_URL: "https://bursary.example/guide?x=1" }),
    ).toEqual(["NEXT_PUBLIC_SITE_URL must be an origin only (no path, query or fragment)"]);
    expect(deploymentProblems({ ...valid, NEXT_PUBLIC_SITE_URL: "not a url" })).toEqual([
      "NEXT_PUBLIC_SITE_URL is not a valid URL",
    ]);
  });

  it("tolerates a trailing slash on the origin", () => {
    expect(deploymentOrigin({ NEXT_PUBLIC_SITE_URL: "https://bursary.example/" })).toBe(
      "https://bursary.example",
    );
    expect(
      deploymentProblems({ ...valid, NEXT_PUBLIC_SITE_URL: "https://bursary.example/" }),
    ).toEqual([]);
  });

  it("needs both mail credentials or neither", () => {
    expect(deploymentProblems({ ...valid, RESEND_API_KEY: "re_test" })).toEqual([
      "RESEND_API_KEY and MAIL_FROM must be set together or left both blank",
    ]);
    expect(deploymentProblems({ ...valid, MAIL_FROM: "awards@bursary.example" })).toEqual([
      "RESEND_API_KEY and MAIL_FROM must be set together or left both blank",
    ]);
    expect(
      deploymentProblems({
        ...valid,
        RESEND_API_KEY: "re_test",
        MAIL_FROM: "awards@bursary.example",
      }),
    ).toEqual([]);
  });

  it("refuses a HSTS_PRELOAD value that is not a boolean", () => {
    expect(deploymentProblems({ ...valid, HSTS_PRELOAD: "1" })).toEqual([
      "HSTS_PRELOAD must be true or false",
    ]);
  });
});

describe("HSTS header", () => {
  it("omits preload unless the origin is permanently HTTPS and the opt-in is set", () => {
    expect(hstsValue({})).toBe(HSTS_MAX_AGE);
    expect(hstsValue({ NEXT_PUBLIC_SITE_URL: "https://bursary.example" })).toBe(HSTS_MAX_AGE);
    expect(
      hstsValue({ HSTS_PRELOAD: "false", NEXT_PUBLIC_SITE_URL: "https://bursary.example" }),
    ).toBe(HSTS_MAX_AGE);
    expect(hstsValue({ HSTS_PRELOAD: "true" })).toBe(HSTS_MAX_AGE);
    expect(hstsValue({ HSTS_PRELOAD: "true", NEXT_PUBLIC_SITE_URL: "http://bursary.example" })).toBe(
      HSTS_MAX_AGE,
    );
  });

  it("adds preload for an explicit opt-in on an HTTPS origin", () => {
    const env = { HSTS_PRELOAD: "TRUE", NEXT_PUBLIC_SITE_URL: "https://bursary.example" };
    expect(hstsPreloadEnabled(env)).toBe(true);
    expect(hstsValue(env)).toBe(`${HSTS_MAX_AGE}; preload`);
  });

  it("reports a preload opt-in that cannot take effect", () => {
    expect(
      deploymentProblems({
        ...valid,
        NEXT_PUBLIC_SITE_URL: "http://bursary.example",
        HSTS_PRELOAD: "true",
      }),
    ).toEqual([
      "NEXT_PUBLIC_SITE_URL must be https in a deployment",
      "HSTS_PRELOAD=true needs an https NEXT_PUBLIC_SITE_URL, or the header omits preload",
    ]);
  });
});

describe("next.config security headers", () => {
  it("sends the HSTS value this environment asks for", async () => {
    const rules = await nextConfig.headers?.();
    const all = rules?.find((rule) => rule.source === "/(.*)")?.headers ?? [];
    const hsts = all.find((header) => header.key === "Strict-Transport-Security");

    expect(hsts?.value).toBe(hstsValue(process.env));
    expect(hsts?.value?.startsWith(HSTS_MAX_AGE)).toBe(true);
    expect(hsts?.value?.includes("preload")).toBe(hstsPreloadEnabled(process.env));
  });

  it("keeps the static headers and the sitemap cache", async () => {
    const rules = await nextConfig.headers?.();
    const all = rules?.find((rule) => rule.source === "/(.*)")?.headers ?? [];
    const keys = all.map((header) => header.key);

    expect(keys).toEqual(
      expect.arrayContaining([
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
        "Strict-Transport-Security",
      ]),
    );
    expect(rules?.find((rule) => rule.source === "/sitemap.xml")?.headers).toContainEqual({
      key: "Cache-Control",
      value: "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    });
  });
});
