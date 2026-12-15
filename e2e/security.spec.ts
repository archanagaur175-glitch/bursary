import { expect, test } from "@playwright/test";

/**
 * The browser enforces the CSP issued by proxy.ts; these checks prove the
 * headers are on the response, each document gets a fresh nonce, and the page
 * still hydrates without a policy violation.
 */
test.describe("security headers and CSP", () => {
  test("every public response carries the static security headers", async ({ request }) => {
    for (const path of ["/", "/sign-in", "/no-such-page"]) {
      const response = await request.get(path);
      const headers = response.headers();

      expect(headers["x-content-type-options"]).toBe("nosniff");
      expect(headers["x-frame-options"]).toBe("DENY");
      expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(headers["permissions-policy"]).toContain("camera=()");
      expect(headers["strict-transport-security"]).toContain("max-age=63072000");
    }
  });

  test("issues a fresh nonce-bound policy and stamps the theme script with it", async ({
    request,
  }) => {
    const first = await request.get("/");
    const second = await request.get("/");

    const policyOf = (value: string | undefined): string => value ?? "";
    const firstPolicy = policyOf(first.headers()["content-security-policy"]);
    const secondPolicy = policyOf(second.headers()["content-security-policy"]);

    expect(firstPolicy).toContain("strict-dynamic");
    expect(firstPolicy).toContain("frame-ancestors 'none'");
    expect(firstPolicy).toContain("object-src 'none'");
    // This suite serves plain HTTP, so the directive is correctly absent; a
    // request a TLS proxy forwarded must carry it.
    expect(firstPolicy).not.toContain("upgrade-insecure-requests");

    const secure = await request.get("/", { headers: { "x-forwarded-proto": "https" } });
    expect(secure.headers()["content-security-policy"]).toContain("upgrade-insecure-requests");

    const nonceOf = (policy: string): string => {
      const match = /'nonce-([^']+)'/.exec(policy);
      if (!match?.[1]) throw new Error("the policy carries no nonce");
      return match[1];
    };
    const firstNonce = nonceOf(firstPolicy);
    const secondNonce = nonceOf(secondPolicy);

    expect(firstNonce).not.toBe(secondNonce);
    expect(await first.text()).toContain(`nonce="${firstNonce}"`);
    expect(await second.text()).toContain(`nonce="${secondNonce}"`);
  });

  test("hydrates the catalogue with no CSP violation", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (message) => {
      if (message.type() === "error" && /content security policy/i.test(message.text())) {
        violations.push(message.text());
      }
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: /find a scholarship/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: /switch to dark theme/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(violations).toEqual([]);
  });
});
