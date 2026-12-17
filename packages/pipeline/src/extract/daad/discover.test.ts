import { describe, expect, it } from "vitest";

import { discoverDaadLinks } from "./discover.js";

describe("DAAD discovery", () => {
  it("finds the same-host scholarship script and strips its query", () => {
    const entry = [
      '<script src="https://www2.daad.de/bundles/daadstipendiendatenbanklsh/data/a/js/scholarships.js?fb=1&amp;cb=2"></script>',
      '<script src="https://www.daad.de/bundles/other/js/scholarships.js"></script>',
      '<script src="/bundles/daadstipendiendatenbanklsh/data/a/js/other.js"></script>',
    ].join("");

    expect(
      discoverDaadLinks(
        "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database",
        entry,
      ),
    ).toEqual([
      "https://www2.daad.de/bundles/daadstipendiendatenbanklsh/data/a/js/scholarships.js",
    ]);
  });

  it("reads TAFFY entries and follows only DAAD detail pages", () => {
    const js =
      'var scholarships = TAFFY([{"sapProgid":1001,"isDaad":1},{"sapProgid":"1002","isDaad":"1"},' +
      '{"sapProgid":1003,"isDaad":0},{"sapProgid":1001,"isDaad":1}]); window.foo = [1];';
    const links = discoverDaadLinks(
      "https://www2.daad.de/bundles/daadstipendiendatenbanklsh/data/a/js/scholarships.js",
      js,
    );

    expect(links).toHaveLength(2);
    expect(links[0]).toContain("?detail=1001");
    expect(links[1]).toContain("?detail=1002");
    expect(discoverDaadLinks("https://example.org/detail", js)).toEqual([]);
    expect(
      discoverDaadLinks(
        "https://www2.daad.de/bundles/daadstipendiendatenbanklsh/data/a/js/scholarships.js",
        "broken",
      ),
    ).toEqual([]);
  });
});
