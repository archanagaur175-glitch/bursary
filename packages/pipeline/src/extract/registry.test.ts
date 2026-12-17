import { describe, expect, it } from "vitest";

import { DaadExtractor } from "./daad/index.js";
import { EdinburghExtractor } from "./edinburgh/index.js";
import { RoutedExtractor, extractorForUrl, isDaadHost } from "./registry.js";

describe("extractor routing", () => {
  it("recognises DAAD hosts only", () => {
    expect(isDaadHost("www2.daad.de")).toBe(true);
    expect(isDaadHost("daad.de")).toBe(true);
    expect(isDaadHost("WWW.DAAD.DE")).toBe(true);
    expect(isDaadHost("www.daad.de")).toBe(true);
    expect(isDaadHost("notdaad.de")).toBe(false);
    expect(isDaadHost("registryservices.ed.ac.uk")).toBe(false);
  });

  it("routes DAAD and Edinburgh URLs to their deterministic readers", () => {
    expect(
      extractorForUrl(
        "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=1",
      ),
    ).toBeInstanceOf(DaadExtractor);
    expect(
      extractorForUrl(
        "https://registryservices.ed.ac.uk/student-funding/postgraduate/international",
      ),
    ).toBeInstanceOf(EdinburghExtractor);
  });

  it("routes discovery through the host extractor", () => {
    const routed = new RoutedExtractor();
    const entry =
      '<script src="/bundles/daadstipendiendatenbanklsh/data/a/js/scholarships.js?x=1"></script>';

    expect(
      routed.discover({
        url: "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database",
        body: entry,
      }),
    ).toEqual([
      "https://www2.daad.de/bundles/daadstipendiendatenbanklsh/data/a/js/scholarships.js",
    ]);
    expect(
      routed.discover({
        url: "https://registryservices.ed.ac.uk/student-funding/postgraduate/international",
        body: '<main><a href="/student-funding/postgraduate/international/award">Award</a></main>',
      }),
    ).toEqual([
      "https://registryservices.ed.ac.uk/student-funding/postgraduate/international/award",
    ]);
  });
});
