/**
 * Deterministic extractor for the University of Edinburgh funding pages.
 *
 * It reads only the fetched page: a detail page needs its lead paragraph and
 * eligibility section and every claim carries a verbatim snippet. Under CR-17
 * a stated study level and a stated value (numeric amount or benefit text) are
 * required, while a silent effort is left null rather than guessed (D012,
 * D013, D053, D065).
 */
import { readFileSync } from "node:fs";

import {
  scholarshipExtractionSchema,
  type EvidenceMap,
  type ScholarshipExtraction,
} from "@bursary/schema";

import {
  buildCountryIndex,
  type CountryIndex,
  type CountryRecord,
} from "../../normalize/country.js";
import { classifyEffort } from "../../normalize/effort.js";
import { discoverFundingLinks } from "./discover.js";
import {
  extractAmount,
  extractCountries,
  extractDeadline,
  extractLevels,
  extractMerit,
  extractNeed,
  extractStudyCountries,
  extractValueText,
  inferAwardType,
  inferRecurrence,
  statusFor,
  type CountryClaim,
  type FlagClaim,
} from "./fields.js";
import { readPage } from "./page.js";
import type { DiscoverInput, ExtractInput, Extractor } from "../types.js";

let cachedCountries: CountryIndex | null | undefined;

function defaultCountryIndex(): CountryIndex | null {
  if (cachedCountries !== undefined) return cachedCountries;
  try {
    const url = new URL("../../../../db/seeds/countries.json", import.meta.url);
    const records = JSON.parse(readFileSync(url, "utf8")) as CountryRecord[];
    cachedCountries = buildCountryIndex(records);
  } catch {
    cachedCountries = null;
  }
  return cachedCountries;
}

export interface EdinburghExtractorOptions {
  /** Override the committed country reference; mostly for tests. */
  countries?: CountryIndex | null;
}

export class EdinburghExtractor implements Extractor {
  readonly name = "edinburgh";
  private readonly countries: CountryIndex | null;

  constructor(options: EdinburghExtractorOptions = {}) {
    this.countries = options.countries === undefined ? defaultCountryIndex() : options.countries;
  }

  discover(input: DiscoverInput): readonly string[] {
    return discoverFundingLinks(input.url, input.body);
  }

  async extract(input: ExtractInput): Promise<ScholarshipExtraction[]> {
    const page = readPage(input.url, input.body);
    if (!page) return [];

    const effort = classifyEffort(page.text);

    const levels = extractLevels(page.text);
    if (!levels) return [];

    const amount = extractAmount(page.text);
    const valueText = amount ? null : extractValueText(page.text);
    if (!amount && !valueText) return [];

    const deadline = extractDeadline(page.text);
    const countries = extractCountries(page.text, this.countries);
    const study = extractStudyCountries(page.text);
    const merit = extractMerit(page.text);
    const need = extractNeed(page.text);
    const status = statusFor(deadline, input.fetchedAt);

    const evidence: EvidenceMap = {
      "eligibility.levels": levels.snippet,
    };

    if (amount) {
      if (amount.min !== null) evidence.amount_min = amount.snippet;
      if (amount.max !== null) evidence.amount_max = amount.snippet;
      evidence.currency = amount.snippet;
    }
    if (valueText) evidence.value_text = valueText.snippet;
    if (deadline.deadline !== null && deadline.snippet !== null) {
      evidence.next_deadline = deadline.snippet;
    }
    if (countries.citizenship) {
      evidence["eligibility.citizenship_in"] = countries.citizenship.snippet;
    }
    if (countries.residency) {
      evidence["eligibility.residency_in"] = countries.residency.snippet;
    }
    if (study) evidence["eligibility.study_countries"] = study.snippet;
    if (merit) evidence["eligibility.merit_based"] = merit.snippet;
    if (need) evidence["eligibility.need_based"] = need.snippet;

    const signals = [
      amount ?? valueText,
      deadline.deadline,
      countries.citizenship,
      countries.residency,
    ].filter(Boolean).length;
    const confidence = signals >= 3 ? 0.75 : signals === 2 ? 0.65 : 0.55;

    const candidate = {
      title: page.title,
      summary: page.lead,
      provider_name: "University of Edinburgh",
      provider_country: "GB",
      provider_url: "https://www.ed.ac.uk/",
      source_url: page.url,
      apply_url: null,
      award_type: inferAwardType(page.title, page.text),
      amount_min: amount?.min ?? null,
      amount_max: amount?.max ?? null,
      awards_count: null,
      currency: amount?.currency ?? null,
      value_text: valueText?.text ?? null,
      effort: effort ?? null,
      effort_hours_est: null,
      status,
      recurrence: inferRecurrence(page.text),
      next_deadline: deadline.deadline,
      eligibility: {
        levels: [...levels.levels],
        citizenship_in: [...(countries.citizenship?.codes ?? [])],
        residency_in: [...(countries.residency?.codes ?? [])],
        study_countries: [...(study?.codes ?? [])],
        merit_based: merit ? true : null,
        need_based: need ? need.value : null,
      },
      evidence: evidence as Record<string, string>,
      confidence,
      last_verified_at: null,
    };

    const parsed = scholarshipExtractionSchema.safeParse(candidate);
    return parsed.success ? [parsed.data] : [];
  }
}

export { discoverFundingLinks } from "./discover.js";
export type { CountryClaim, FlagClaim };
