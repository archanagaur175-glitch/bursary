import { expect, test } from "@playwright/test";

const slug = "intermaths-erasmus-mundus-joint-master";

/**
 * The document head and the social card are generated surfaces, so they are
 * checked as a browser sees them rather than from the source that produced
 * them. The configured origin is whatever the build was given; the assertions
 * compare against the page's own location.
 */
test.describe("scholarship metadata", () => {
  test("serves a complete head and one JSON-LD record", async ({ page }) => {
    await page.goto(`/s/${slug}`);

    await expect(page).toHaveTitle(/InterMaths.*\| Bursary$/);

    const attribute = async (selector: string, name: string) =>
      (await page.locator(selector).first().getAttribute(name)) ?? null;

    const head = {
      description: await attribute('meta[name="description"]', "content"),
      canonical: await attribute('link[rel="canonical"]', "href"),
      ogTitle: await attribute('meta[property="og:title"]', "content"),
      ogType: await attribute('meta[property="og:type"]', "content"),
      ogImage: await attribute('meta[property="og:image"]', "content"),
      twitterCard: await attribute('meta[name="twitter:card"]', "content"),
      twitterImage: await attribute('meta[name="twitter:image"]', "content"),
    };

    expect(head.description).toBeTruthy();
    expect(head.canonical).toBeTruthy();
    // The origin comes from the build-time site URL (P4-T08 sets it), so the
    // path and its absoluteness are what this check can honestly assert.
    const canonical = new URL(head.canonical ?? page.url());
    expect(canonical.pathname).toBe(`/s/${slug}`);
    expect(head.ogTitle).toContain("InterMaths");
    expect(head.ogType).toBe("article");
    expect(head.ogImage).toContain(`/s/${slug}/opengraph-image`);
    expect(head.twitterCard).toBe("summary_large_image");
    expect(head.twitterImage).toBe(head.ogImage);

    const records = page.locator('script[type="application/ld+json"]');
    await expect(records).toHaveCount(1);
    const jsonLd = JSON.parse((await records.first().textContent()) ?? "{}") as {
      "@type"?: string;
      url?: string;
      amount?: { value?: number; currency?: string };
    };
    expect(jsonLd["@type"]).toBe("MonetaryGrant");
    expect(jsonLd.url).toBe(head.canonical);
    expect(jsonLd.amount).toEqual({ "@type": "MonetaryAmount", value: 1400, currency: "EUR" });
  });

  test("renders a 1200 by 630 card for a known slug", async ({ request }) => {
    const response = await request.get(`/s/${slug}/opengraph-image`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");

    const body = await response.body();
    expect(body.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(body.readUInt32BE(16)).toBe(1200);
    expect(body.readUInt32BE(20)).toBe(630);
    expect(body.length).toBeGreaterThan(20_000);
  });

  test("answers 404 for an unknown slug, and its card does too", async ({ page, request }) => {
    const response = await page.goto("/s/no-such-scholarship");
    expect(response?.status()).toBe(404);

    // The sitemap and the OG card agree with the page: a slug that does not
    // exist has no card, rather than a branded placeholder claiming it does.
    const card = await request.get("/s/no-such-scholarship/opengraph-image");
    expect(card.status()).toBe(404);
  });
});
