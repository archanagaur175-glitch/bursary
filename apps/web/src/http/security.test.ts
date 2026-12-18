import { describe, expect, it } from "vitest";

import { readJson } from "./body";
import { contentSecurityPolicy, isSecureRequest } from "./csp";
import { clientKey } from "./limiters";
import { isSameOrigin } from "./origin";

describe("the same-origin check", () => {
  const request = (url: string, origin?: string): Request => {
    const headers = origin === undefined ? undefined : { origin };
    return new Request(url, { headers });
  };

  it("accepts our own origin and the request's own origin", () => {
    expect(
      isSameOrigin(request("http://localhost:3000/api/applications", "http://localhost:3000")),
    ).toBe(true);
    expect(
      isSameOrigin(request("http://127.0.0.1:3000/api/applications", "http://127.0.0.1:3000")),
    ).toBe(true);
  });

  it("refuses another origin, a missing origin and the opaque null origin", () => {
    expect(
      isSameOrigin(request("http://localhost:3000/api/applications", "https://evil.example")),
    ).toBe(false);
    expect(isSameOrigin(request("http://localhost:3000/api/applications"))).toBe(false);
    expect(isSameOrigin(request("http://localhost:3000/api/applications", "null"))).toBe(false);
    expect(isSameOrigin(request("http://localhost:3000/api/applications", "not a url"))).toBe(
      false,
    );
  });
});

describe("the Content-Security-Policy", () => {
  it("binds scripts to the nonce and closes the dangerous directives", () => {
    const policy = contentSecurityPolicy("abc123", false);

    expect(policy).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("base-uri 'none'");
    expect(policy).toContain("form-action 'self'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });

  it("upgrades insecure requests only for an HTTPS request", () => {
    expect(contentSecurityPolicy("abc123", true)).toContain("upgrade-insecure-requests");
  });

  it("recognises a secure request from the URL or the proxy header", () => {
    expect(isSecureRequest("https:", null)).toBe(true);
    expect(isSecureRequest("http:", "https")).toBe(true);
    expect(isSecureRequest("http:", "https, http")).toBe(true);
    expect(isSecureRequest("http:", null)).toBe(false);
    expect(isSecureRequest("http:", "http")).toBe(false);
  });
});

describe("the JSON body reader", () => {
  const post = (body: string, headers: Record<string, string> = {}): Request =>
    new Request("http://localhost:3000/api/applications", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body,
    });

  it("parses a small body", async () => {
    const result = await readJson(post(JSON.stringify({ stage: "preparing" })));
    expect(result).toEqual({ ok: true, data: { stage: "preparing" } });
  });

  it("refuses malformed JSON with a 400", async () => {
    const result = await readJson(post("{ not json"));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(400);
  });

  it("refuses a declared or actual body over the limit with a 413", async () => {
    const declared = await readJson(post("{}", { "content-length": "20000" }));
    expect(declared.ok).toBe(false);
    if (!declared.ok) expect(declared.response.status).toBe(413);

    const actual = await readJson(post(JSON.stringify({ text: "a".repeat(20_000) })));
    expect(actual.ok).toBe(false);
    if (!actual.ok) expect(actual.response.status).toBe(413);
  });
});

describe("the client key", () => {
  it("reads the first forwarded address, then the real address, then a local bucket", () => {
    const headers = (values: Record<string, string>): Request =>
      new Request("http://localhost:3000/", { headers: values });

    expect(clientKey(headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientKey(headers({ "x-real-ip": "203.0.113.8" }))).toBe("203.0.113.8");
    expect(clientKey(headers({}))).toBe("local");
  });
});
