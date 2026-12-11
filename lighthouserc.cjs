/**
 * Lighthouse CI budgets for the Phase 2 surfaces.
 *
 * Accessibility and best practices are errors because they are part of "done";
 * performance and the metric budgets are warnings for now — a shared CI runner
 * is noisy, and P4-T02 turns the measured cost into hard numbers once the
 * surface is complete. CLS is an error because layout stability is not a
 * machine-speed measurement.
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
        "categories:performance": ["warn", { minScore: 0.8 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "largest-contentful-paint": ["warn", { maxNumericValue: 3000 }],
        "total-blocking-time": ["warn", { maxNumericValue: 300 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci" },
  },
};
