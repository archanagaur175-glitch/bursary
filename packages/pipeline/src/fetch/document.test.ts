import { describe, expect, it } from "vitest";

import {
  createHostRateLimiter,
  fetchDocument,
  fetchRobots,
  hashBody,
} from "./document.js";

const userAgent = "BursaryBot/0.1 (+https://example.org; test)";

function stubFetch(
  handler: (url: URL, init: RequestInit) => Response | Promise<Response>,
): typeof fetch {
  return (async (...args: Parameters<typeof fetch>) => {
    const [input, init] = args;
    return handler(input instanceof URL ? input : new URL(String(input)), init ?? {});
  }) as typeof fetch;
}

function headersOf(init: RequestInit): Headers {
  return new Headers(init.headers);
}

describe("content hashing", () => {
  it("returns a stable SHA-256 hex digest", () => {
    const first = hashBody("<html>scholarship</html>");

    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(hashBody("<html>scholarship</html>")).toBe(first);
    expect(hashBody("<html>changed</html>")).not.toBe(first);
  });
});

describe("document fetcher", () => {
  it("sends our user agent and hashes a textual body", async () => {
    let seenUserAgent: string | null = null;
    let seenSignal: unknown = null;
    const fetchImpl = stubFetch((url, init) => {
      seenUserAgent = new Headers(init.headers).get("user-agent");
      seenSignal = init.signal;
      expect(url.host).toBe("example.org");
      return new Response("<html>hello</html>", {
        status: 200,
        headers: { "content-type": "text/html; charset=utf-8", etag: '"v1"' },
      });
    });

    const result = await fetchDocument("https://example.org/page", {
      userAgent,
      rateLimitMs: 1000,
      fetchImpl,
      now: () => Date.parse("2026-12-07T12:00:00Z"),
    });

    expect(result.status).toBe(200);
    expect(result.notModified).toBe(false);
    expect(result.body).toBe("<html>hello</html>");
    expect(result.contentHash).toBe(hashBody("<html>hello</html>"));
    expect(result.etag).toBe('"v1"');
    expect(result.fetchedAt).toBe("2026-12-07T12:00:00.000Z");
    expect(seenUserAgent).toBe(userAgent);
    expect(seenSignal).toBeInstanceOf(AbortSignal);
  });

  it("sends stored validators and reports 304 without a body", async () => {
    const fetchImpl = stubFetch((_url, init) => {
      const headers = headersOf(init);
      expect(headers.get("if-none-match")).toBe('"v1"');
      expect(headers.get("if-modified-since")).toBe("Mon, 07 Dec 2026 10:00:00 GMT");
      return new Response(null, { status: 304 });
    });

    const result = await fetchDocument("https://example.org/page", {
      userAgent,
      rateLimitMs: 1000,
      etag: '"v1"',
      lastModified: "Mon, 07 Dec 2026 10:00:00 GMT",
      fetchImpl,
    });

    expect(result.status).toBe(304);
    expect(result.notModified).toBe(true);
    expect(result.body).toBeNull();
    expect(result.contentHash).toBeNull();
    expect(result.etag).toBe('"v1"');
  });

  it("does not read a binary body", async () => {
    const fetchImpl = stubFetch(
      () =>
        new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { "content-type": "image/png" },
        }),
    );

    const result = await fetchDocument("https://example.org/logo.png", {
      userAgent,
      rateLimitMs: 1000,
      fetchImpl,
    });

    expect(result.status).toBe(200);
    expect(result.body).toBeNull();
    expect(result.contentHash).toBeNull();
  });

  it("returns an HTTP error status instead of throwing", async () => {
    const fetchImpl = stubFetch(() => new Response("missing", { status: 404 }));

    const result = await fetchDocument("https://example.org/gone", {
      userAgent,
      rateLimitMs: 1000,
      fetchImpl,
    });

    expect(result.status).toBe(404);
    expect(result.contentHash).toBeNull();
  });

  it("returns a manual redirect with its Location for a robots check", async () => {
    let seenRedirect: string | undefined;
    const fetchImpl = stubFetch((_url, init) => {
      seenRedirect = init.redirect;
      return new Response(null, {
        status: 302,
        headers: { location: "https://other.example/final" },
      });
    });

    const result = await fetchDocument("https://example.org/page", {
      userAgent,
      rateLimitMs: 1000,
      fetchImpl,
      redirect: "manual",
    });

    expect(seenRedirect).toBe("manual");
    expect(result.status).toBe(302);
    expect(result.location).toBe("https://other.example/final");
    expect(result.body).toBeNull();
  });
});

describe("host rate limiter", () => {
  it("does not wait for the first request, then spaces calls", async () => {
    let clock = 0;
    const waits: number[] = [];
    const wait = createHostRateLimiter({
      now: () => clock,
      sleep: async (ms) => {
        waits.push(ms);
        clock += ms;
      },
    });

    await wait("example.org", 1000);
    clock += 400;
    await wait("example.org", 1000);
    await wait("other.org", 1000);

    expect(waits).toEqual([600]);
  });
});

describe("robots fetcher", () => {
  it("parses an available robots.txt", async () => {
    const fetchImpl = stubFetch(
      () =>
        new Response("User-agent: *\nDisallow: /private/", {
          status: 200,
          headers: { "content-type": "text/plain" },
        }),
    );

    const rules = await fetchRobots("https://example.org/scholarships", {
      userAgent,
      fetchImpl,
    });

    expect(rules.fetched).toBe(true);
    expect(rules.disallow).toEqual(["/private/"]);
  });

  it("allows crawling when robots.txt is missing", async () => {
    const fetchImpl = stubFetch(() => new Response("not found", { status: 404 }));

    const rules = await fetchRobots("https://example.org/scholarships", {
      userAgent,
      fetchImpl,
    });

    expect(rules.fetched).toBe(false);
    expect(rules.notes).toContain("404");
    expect(rules.disallow).toEqual([]);
  });
});
