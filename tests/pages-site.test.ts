import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

import { LIVE_APP_PLACEHOLDER, liveAppOrigin, renderLandingPage } from "../scripts/pages-site.mjs";

interface WorkflowStep {
  id?: string;
  uses?: string;
  run?: string;
  env?: Record<string, string>;
  with?: Record<string, string>;
}

interface WorkflowJob {
  environment?: { name?: string; url?: string };
  steps?: WorkflowStep[];
}

interface Workflow {
  jobs?: Record<string, WorkflowJob>;
  permissions?: Record<string, string>;
}

const root = join(import.meta.dirname, "..");
const siteDir = join(root, "site");
const siteHtml = readFileSync(join(siteDir, "index.html"), "utf8");
const siteCss = readFileSync(join(siteDir, "styles.css"), "utf8");
const pagesPath = join(root, ".github/workflows/pages.yml");
const pagesText = readFileSync(pagesPath, "utf8");
const pages = parse(pagesText) as Workflow;

function stepsOf(job: WorkflowJob | undefined): WorkflowStep[] {
  return job?.steps ?? [];
}

describe("landing page", () => {
  it("ships one HTML file, one stylesheet and the existing icon", () => {
    expect(readdirSync(siteDir).sort()).toEqual(["icon.svg", "index.html", "styles.css"]);
    expect(readFileSync(join(siteDir, "icon.svg"), "utf8")).toBe(
      readFileSync(join(root, "apps/web/app/icon.svg"), "utf8"),
    );
  });

  it("uses a meta CSP and no JavaScript or inline styling", () => {
    expect(siteHtml).toContain('http-equiv="Content-Security-Policy"');
    expect(siteHtml).toContain(
      "default-src 'none'; style-src 'self'; img-src 'self'; " +
        "base-uri 'none'; form-action 'none'",
    );
    expect(siteHtml).not.toContain("unsafe-inline");
    expect(siteHtml).not.toMatch(/<script\b/i);
    expect(siteHtml).not.toMatch(/\son[a-z]+\s*=/i);
    expect(siteHtml).not.toMatch(/\sstyle\s*=/i);
    expect(siteHtml).toContain('<link rel="stylesheet" href="styles.css" />');
    expect(siteCss).not.toContain("@import");
    expect(siteCss).not.toContain("url(");
  });

  it("links to the configured live app only after rendering", () => {
    expect(siteHtml.split(LIVE_APP_PLACEHOLDER)).toHaveLength(2);
    const rendered = renderLandingPage(siteHtml, "https://bursary.example");
    expect(rendered).toContain('href="https://bursary.example"');
    expect(rendered).not.toContain(LIVE_APP_PLACEHOLDER);
    expect(rendered).not.toMatch(/<script\b/i);
  });

  it("refuses a page without exactly one placeholder", () => {
    expect(() =>
      renderLandingPage('<a href="https://bursary.example">Open</a>', "https://bursary.example"),
    ).toThrow("exactly one live-app placeholder");
    expect(() =>
      renderLandingPage(
        `<a href="${LIVE_APP_PLACEHOLDER}">One</a><a href="${LIVE_APP_PLACEHOLDER}">Two</a>`,
        "https://bursary.example",
      ),
    ).toThrow("exactly one live-app placeholder");
  });
});

describe("live app origin for the landing page", () => {
  it("accepts an https origin with or without a trailing slash", () => {
    expect(liveAppOrigin({ NEXT_PUBLIC_SITE_URL: "https://bursary.onrender.com" })).toEqual({
      ok: true,
      origin: "https://bursary.onrender.com",
    });
    expect(liveAppOrigin({ NEXT_PUBLIC_SITE_URL: " https://bursary.onrender.com/ " })).toEqual({
      ok: true,
      origin: "https://bursary.onrender.com",
    });
  });

  it("refuses missing, non-https, path, query, fragment and credential values", () => {
    const cases: Array<[string | undefined, string]> = [
      [undefined, "not set"],
      ["", "not set"],
      ["not-a-url", "not a valid URL"],
      ["http://bursary.onrender.com", "must be https"],
      ["https://bursary.onrender.com/app", "origin only"],
      ["https://bursary.onrender.com/?x=1", "origin only"],
      ["https://bursary.onrender.com/#top", "origin only"],
      ["https://user:pass@bursary.onrender.com", "credentials"],
    ];

    for (const [value, message] of cases) {
      const result = liveAppOrigin({ NEXT_PUBLIC_SITE_URL: value });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.problem).toContain(message);
    }
  });
});

describe("Pages workflow", () => {
  it("publishes on main pushes to the site and can run by hand", () => {
    expect(pagesText).toContain("branches: [main]");
    expect(pagesText).toContain("workflow_dispatch:");
    expect(pagesText).toContain('"site/**"');
  });

  it("uses the official Pages permissions and actions for the site directory", () => {
    expect(pages.permissions?.["pages"]).toBe("write");
    expect(pages.permissions?.["id-token"]).toBe("write");
    expect(pages.permissions?.["contents"]).toBe("read");

    const job = pages.jobs?.deploy;
    expect(job?.environment?.name).toBe("github-pages");
    const steps = stepsOf(job);

    const render = steps.find((step) => step.run?.includes("node scripts/pages-site.mjs"));
    expect(render?.run).toBe("node scripts/pages-site.mjs site/index.html");
    expect(render?.env?.NEXT_PUBLIC_SITE_URL).toBe("${{ vars.NEXT_PUBLIC_SITE_URL }}");

    expect(steps.some((step) => step.uses === "actions/configure-pages@v5")).toBe(true);
    const upload = steps.find((step) => step.uses === "actions/upload-pages-artifact@v3");
    expect(upload?.with?.path).toBe("site");
    expect(steps.some((step) => step.uses === "actions/deploy-pages@v4")).toBe(true);
  });
});
