import { expect, test } from "@playwright/test";

const slug = "intermaths-erasmus-mundus-joint-master";

/** The sitemap lists absolute addresses under whatever origin the build used. */
function sameOrigin(origin: string, loc: string): boolean {
  return new URL(loc).origin === new URL(origin).origin;
}

test.describe("search engine surfaces", () => {
  test("robots.txt keeps private surfaces out and names the sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/plain");

    const body = await response.text();
    expect(body).toContain("User-Agent: *");
    expect(body).toContain("Allow: /");
    for (const path of ["/api/", "/onboarding", "/matches", "/tracker", "/filters", "/sign-in"]) {
      expect(body).toContain(`Disallow: ${path}`);
    }
    expect(body).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/);
  });

  test("sitemap.xml lists the catalogue and the live awards", async ({ request, baseURL }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("xml");

    const xml = await response.text();
    const origin = baseURL ?? "http://localhost:3000";
    expect(xml).toContain("<urlset");
    expect(xml).toContain(`<loc>${new URL("/", origin).toString()}</loc>`);
    expect(xml).toContain(`<loc>${new URL(`/s/${slug}`, origin).toString()}</loc>`);

    const locations = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locations.length).toBeGreaterThan(1);
    expect(locations.every((loc) => sameOrigin(origin, loc ?? ""))).toBe(true);
  });

  test("the catalogue canonicalises to the unfiltered index", async ({ page }) => {
    await page.goto("/?level=pg&sort=amount");
    const href = await page.locator('link[rel="canonical"]').first().getAttribute("href");
    const canonical = new URL(href ?? page.url());
    expect(canonical.pathname).toBe("/");
    expect(canonical.search).toBe("");

    const ogUrl = await page.locator('meta[property="og:url"]').first().getAttribute("content");
    expect(new URL(ogUrl ?? page.url()).pathname).toBe("/");
  });

  test("caches a scholarship card instead of rendering it on every request", async ({
    request,
  }) => {
    const response = await request.get(`/s/${slug}/opengraph-image`);
    expect(response.status()).toBe(200);
    const cache = response.headers()["cache-control"] ?? "";
    expect(cache).toContain("s-maxage");
    expect(cache).toContain("stale-while-revalidate");
  });
});
