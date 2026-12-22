import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { sourceDefinitionSchema, type SourceDefinition } from "@bursary/schema";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CrawlRefusedError, crawlSource, formatCrawlOutcome } from "./crawl.js";
import { hashBody } from "./fetch/document.js";

const userAgent = "BursaryBot/0.1 (+https://example.org; test)";

function definition(overrides: Partial<SourceDefinition> = {}): SourceDefinition {
  return sourceDefinitionSchema.parse({
    slug: "example-source",
    name: "Example Source",
    kind: "catalogue",
    tier: "A",
    country: null,
    base_url: "https://example.org/scholarships",
    robots_url: "https://example.org/robots.txt",
    tos_url: null,
    enabled: true,
    approval_status: "approved",
    approved_at: "2026-12-07T12:00:00Z",
    approved_by: "archanagaur175-glitch",
    robots_findings: "allowed",
    tos_findings: "allowed",
    rate_limit_ms: 1000,
    user_agent: userAgent,
    discovery: "manual",
    notes: null,
    ...overrides,
  });
}

function stubFetch(
  handler: (url: URL, init: RequestInit) => Response | Promise<Response>,
): typeof fetch {
  return (async (...args: Parameters<typeof fetch>) => {
    const [input, init] = args;
    return handler(input instanceof URL ? input : new URL(String(input)), init ?? {});
  }) as typeof fetch;
}

function robotsResponse(body = "User-agent: *\nAllow: /"): Response {
  return new Response(body, { status: 200, headers: { "content-type": "text/plain" } });
}

let dir: string;
let statePath: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "bursary-crawl-"));
  statePath = join(dir, "crawl-state.json");
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("crawl source", () => {
  it("fetches the entry page, stores validators and revalidates with 304", async () => {
    const body = "<html>catalogue v1</html>";
    const documentCalls: Array<string | null> = [];
    const fetchImpl = stubFetch((url, init) => {
      if (url.pathname === "/robots.txt") return robotsResponse();
      documentCalls.push(new Headers(init.headers).get("if-none-match"));
      if (documentCalls.length === 1) {
        return new Response(body, {
          status: 200,
          headers: { "content-type": "text/html", etag: '"v1"' },
        });
      }
      return new Response(null, { status: 304 });
    });

    const first = await crawlSource({
      source: definition(),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
    });

    expect(first.status).toBe(200);
    expect(first.robots.allowed).toBe(true);
    expect(first.contentHash).toBe(hashBody(body));

    const second = await crawlSource({
      source: definition(),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
    });

    expect(second.status).toBe(304);
    expect(second.notModified).toBe(true);
    expect(second.contentHash).toBe(hashBody(body));
    expect(documentCalls).toEqual([null, '"v1"']);

    const state = JSON.parse(await readFile(statePath, "utf8")) as Record<
      string,
      { contentHash: string }
    >;
    expect(state["https://example.org/scholarships"]?.contentHash).toBe(hashBody(body));
  });

  it("does not request a path that robots.txt disallows", async () => {
    const requested: string[] = [];
    const fetchImpl = stubFetch((url) => {
      requested.push(url.pathname);
      return robotsResponse("User-agent: *\nDisallow: /");
    });

    const outcome = await crawlSource({
      source: definition(),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
    });

    expect(outcome.robots.allowed).toBe(false);
    expect(outcome.error).toMatch(/robots\.txt disallows/);
    expect(outcome.status).toBeNull();
    expect(requested).toEqual(["/robots.txt"]);
  });

  it("refuses a source that is not enabled or approved", async () => {
    const fetchImpl = stubFetch(() => robotsResponse());

    await expect(
      crawlSource({
        source: definition({ enabled: false }),
        statePath,
        fetchImpl,
      }),
    ).rejects.toBeInstanceOf(CrawlRefusedError);

    const pending: SourceDefinition = { ...definition(), approval_status: "pending" };
    await expect(crawlSource({ source: pending, statePath, fetchImpl })).rejects.toBeInstanceOf(
      CrawlRefusedError,
    );
  });

  it("checks the redirect target's robots before requesting it", async () => {
    const requested: string[] = [];
    const fetchImpl = stubFetch((url, init) => {
      requested.push(url.toString());
      if (url.host === "example.org" && url.pathname === "/robots.txt") {
        return robotsResponse("User-agent: *\nAllow: /");
      }
      if (url.host === "other.example" && url.pathname === "/robots.txt") {
        return robotsResponse("User-agent: *\nDisallow: /");
      }
      expect(init.redirect).toBe("manual");
      return new Response(null, {
        status: 301,
        headers: { location: "https://other.example/final" },
      });
    });

    const outcome = await crawlSource({
      source: definition(),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
    });

    expect(outcome.finalUrl).toBe("https://other.example/final");
    expect(outcome.robots.allowed).toBe(false);
    expect(outcome.body).toBeNull();
    expect(outcome.error).toMatch(/final host/);
    expect(formatCrawlOutcome(outcome)).toContain("Final:   https://other.example/final");
    expect(requested).toEqual([
      "https://example.org/robots.txt",
      "https://example.org/scholarships",
      "https://other.example/robots.txt",
    ]);
  });

  it("checks same-host redirect targets against robots without requesting them", async () => {
    const requested: string[] = [];
    const fetchImpl = stubFetch((url, init) => {
      requested.push(url.toString());
      if (url.pathname === "/robots.txt") {
        return robotsResponse("User-agent: *\nAllow: /\nDisallow: /funding/opportunities?*");
      }
      expect(init.redirect).toBe("manual");
      return new Response(null, {
        status: 302,
        headers: { location: "/funding/opportunities?sort=deadline" },
      });
    });

    const outcome = await crawlSource({
      source: definition({
        base_url: "https://example.org/funding/opportunities/cise",
      }),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
    });

    expect(outcome.finalUrl).toBe("https://example.org/funding/opportunities?sort=deadline");
    expect(outcome.robots.allowed).toBe(false);
    expect(outcome.body).toBeNull();
    expect(outcome.contentHash).toBeNull();
    expect(outcome.error).toBe("robots.txt disallows this path after redirect");
    expect(requested).toEqual([
      "https://example.org/robots.txt",
      "https://example.org/funding/opportunities/cise",
    ]);
  });

  it("keeps the body when the redirect host allows the path", async () => {
    const body = "<html>allowed final</html>";
    const fetchImpl = stubFetch((url, init) => {
      if (url.pathname === "/robots.txt") return robotsResponse();
      expect(init.redirect).toBe("manual");
      if (url.host === "example.org") {
        return new Response(null, {
          status: 302,
          headers: { location: "https://other.example/final" },
        });
      }
      return new Response(body, {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    });

    const outcome = await crawlSource({
      source: definition(),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
    });

    expect(outcome.finalUrl).toBe("https://other.example/final");
    expect(outcome.robots.allowed).toBe(true);
    expect(outcome.body).toBe(body);
    expect(outcome.contentHash).toBe(hashBody(body));
  });

  it("records an HTTP failure without writing crawl state", async () => {
    const fetchImpl = stubFetch((url) =>
      url.pathname === "/robots.txt"
        ? robotsResponse()
        : new Response("gone", { status: 404, headers: { "content-type": "text/html" } }),
    );

    const outcome = await crawlSource({
      source: definition(),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
    });

    expect(outcome.status).toBe(404);
    expect(outcome.contentHash).toBeNull();
    await expect(readFile(statePath, "utf8")).rejects.toMatchObject({ code: "ENOENT" });
  });
});

describe("crawl formatting", () => {
  it("prints the status, hash and robots decision", async () => {
    const fetchImpl = stubFetch((url) =>
      url.pathname === "/robots.txt"
        ? robotsResponse("User-agent: *\nCrawl-delay: 2")
        : new Response("<html>x</html>", {
            status: 200,
            headers: { "content-type": "text/html" },
          }),
    );

    const outcome = await crawlSource({
      source: definition(),
      statePath,
      fetchImpl,
      sleep: async () => undefined,
      now: () => Date.parse("2026-12-07T12:00:00Z"),
    });
    const text = formatCrawlOutcome(outcome);

    expect(text).toContain("Source:  example-source");
    expect(text).toContain("robots:  allowed");
    expect(text).toContain("2000 ms delay");
    expect(text).toContain("HTTP:    200");
    expect(text).toMatch(/sha256: {2}[a-f0-9]{64}/);
  });
});
