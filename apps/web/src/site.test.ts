import { afterEach, describe, expect, it } from "vitest";

import { siteUrl } from "./site";

const original = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = original;
});

describe("the public site origin", () => {
  it("falls back to localhost when nothing is configured", () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(siteUrl()).toBe("http://localhost:3000");
  });

  it("keeps only the origin of a configured URL", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://bursary.example/guide?x=1";
    expect(siteUrl()).toBe("https://bursary.example");
  });

  it("falls back instead of throwing on a malformed value", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "not a url";
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});
