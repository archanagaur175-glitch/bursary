import { describe, expect, it } from "vitest";

import { isPathAllowed, parseRobots } from "./robots.js";

const userAgent = "BursaryBot/0.1 (+https://example.org; test)";

describe("robots parser", () => {
  it("reads the wildcard group, its rules and crawl delay", () => {
    const rules = parseRobots(
      ["User-agent: *", "Disallow: /private/", "Allow: /private/ok", "Crawl-delay: 2"].join("\n"),
      userAgent,
    );

    expect(rules.fetched).toBe(true);
    expect(rules.disallow).toEqual(["/private/"]);
    expect(rules.allow).toEqual(["/private/ok"]);
    expect(rules.crawlDelayMs).toBe(2000);
    expect(isPathAllowed(rules, "/private/secret")).toBe(false);
    expect(isPathAllowed(rules, "/private/ok/page")).toBe(true);
    expect(isPathAllowed(rules, "/scholarships")).toBe(true);
  });

  it("prefers our named group over the wildcard group", () => {
    const rules = parseRobots(
      [
        "User-agent: *",
        "Disallow: /",
        "",
        "User-agent: BursaryBot",
        "Disallow: /blocked/",
      ].join("\n"),
      userAgent,
    );

    expect(rules.notes).toBe("matched our user-agent group");
    expect(isPathAllowed(rules, "/scholarships")).toBe(true);
    expect(isPathAllowed(rules, "/blocked/page")).toBe(false);
  });

  it("supports wildcards and the end anchor", () => {
    const rules = parseRobots(
      [
        "User-agent: *",
        "Disallow: /*?*",
        "Disallow: /*.pdf$",
        "Allow: /files/*.pdf$",
      ].join("\n"),
      userAgent,
    );

    expect(isPathAllowed(rules, "/search?q=1")).toBe(false);
    expect(isPathAllowed(rules, "/report.pdf")).toBe(false);
    expect(isPathAllowed(rules, "/files/report.pdf")).toBe(true);
    expect(isPathAllowed(rules, "/files/report.pdf?download=1")).toBe(false);
  });

  it("treats an empty disallow as permission", () => {
    const rules = parseRobots("User-agent: *\nDisallow:", userAgent);

    expect(rules.disallow).toEqual([]);
    expect(isPathAllowed(rules, "/anything")).toBe(true);
  });

  it("does not restrict a host without a matching group", () => {
    const rules = parseRobots("User-agent: Googlebot\nDisallow: /", userAgent);

    expect(rules.notes).toBe("no matching user-agent group");
    expect(isPathAllowed(rules, "/scholarships")).toBe(true);
  });
});
