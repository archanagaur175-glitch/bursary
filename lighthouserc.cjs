/**
 * Lighthouse CI budgets for the public surfaces (P4-T02).
 *
 * Accessibility, best practices, SEO, performance, LCP, TBT and CLS are all
 * errors: the interface is complete enough to hold hard numbers, and a shared
 * runner may be noisy on a metric but not to the point of crossing these
 * budgets by accident (measured 2026-12-14: `/` 0.98, detail 1.0, LCP ~0.2 s,
 * TBT ~5 ms, CLS 0 against caps of 0.9 / 2.5 s / 200 ms / 0.1).
 */
module.exports = {
  ci: {
    collect: {
      startServerCommand: "pnpm --filter @bursary/web exec next start -p 3100",
      startServerReadyPattern: "Ready in",
      url: [
        "http://127.0.0.1:3100/",
        "http://127.0.0.1:3100/s/intermaths-erasmus-mundus-joint-master",
      ],
      numberOfRuns: 1,
      settings: {
        preset: "desktop",
        chromeFlags: "--headless=new --no-sandbox --disable-dev-shm-usage",
      },
    },
    assert: {
      assertions: {
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:performance": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 2500 }],
        "total-blocking-time": ["error", { maxNumericValue: 200 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
