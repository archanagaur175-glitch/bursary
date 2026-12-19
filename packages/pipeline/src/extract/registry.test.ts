import { describe, expect, it } from "vitest";

import { DaadExtractor } from "./daad/index.js";
import { EdinburghExtractor } from "./edinburgh/index.js";
import type { GenericHostConfig } from "./generic/config.js";
import { GenericHtmlExtractor } from "./generic/index.js";
import { RoutedExtractor, extractorForUrl, isDaadHost, isEdinburghHost } from "./registry.js";

const genericConfig: GenericHostConfig = {
  id: "sample",
  hosts: ["awards.sample.edu"],
  aliases: { "www.awards.sample.edu": "awards.sample.edu" },
  discoverSelector: "#list",
  detailPath: "/awards/",
  excludePath: "/awards/archive/",
  contentSelector: "#content",
  titleSelector: "h1",
  summarySelector: ".summary",
  providerName: "Sample University",
  providerCountry: "US",
  providerUrl: "https://awards.sample.edu/",
};

describe("extractor routing", () => {
  it("recognises DAAD and Edinburgh hosts", () => {
    expect(isDaadHost("www2.daad.de")).toBe(true);
    expect(isDaadHost("daad.de")).toBe(true);
    expect(isDaadHost("WWW.DAAD.DE")).toBe(true);
    expect(isDaadHost("www.daad.de")).toBe(true);
    expect(isDaadHost("notdaad.de")).toBe(false);
    expect(isDaadHost("registryservices.ed.ac.uk")).toBe(false);

    expect(isEdinburghHost("registryservices.ed.ac.uk")).toBe(true);
    expect(isEdinburghHost("WWW.ED.AC.UK")).toBe(true);
    expect(isEdinburghHost("www2.daad.de")).toBe(false);
    expect(isEdinburghHost("not-ed.ac.uk")).toBe(false);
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

  it("routes configured generic hosts and aliases, while DAAD and Edinburgh keep priority", () => {
    const configured = { configs: [genericConfig] };
    const generic = extractorForUrl("https://awards.sample.edu/awards/one", configured);
    const alias = extractorForUrl("https://www.awards.sample.edu/awards/one", configured);

    expect(generic).toBeInstanceOf(GenericHtmlExtractor);
    expect(generic.name).toBe("generic:sample");
    expect(alias).toBeInstanceOf(GenericHtmlExtractor);
    expect(extractorForUrl("https://awards.sample.edu/awards/one")).toBeInstanceOf(
      EdinburghExtractor,
    );

    const overlapping: GenericHostConfig = {
      ...genericConfig,
      hosts: ["www2.daad.de", "registryservices.ed.ac.uk"],
    };
    const options = { configs: [overlapping] };
    expect(
      extractorForUrl(
        "https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=1",
        options,
      ),
    ).toBeInstanceOf(DaadExtractor);
    expect(
      extractorForUrl(
        "https://registryservices.ed.ac.uk/student-funding/postgraduate/international",
        options,
      ),
    ).toBeInstanceOf(EdinburghExtractor);
  });

  it("routes generic discovery through RoutedExtractor options", () => {
    const routed = new RoutedExtractor({ configs: [genericConfig] });
    const body = [
      '<div id="list">',
      '<a href="/awards/one">One</a>',
      '<a href="/awards/archive/old">Old</a>',
      '<a href="https://other.edu/awards/two">Other</a>',
      "</div>",
    ].join("");

    expect(routed.discover({ url: "https://www.awards.sample.edu/list", body })).toEqual([
      "https://awards.sample.edu/awards/one",
    ]);
  });
});
