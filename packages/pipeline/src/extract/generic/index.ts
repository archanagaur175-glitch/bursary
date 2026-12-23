/**
 * Generic evidence-backed HTML extractor driven by a per-host config.
 *
 * It reads one configured detail page: every non-null claim carries a verbatim
 * snippet cut from the page text (preferring the configured content region
 * when the full page text contains it, so navigation wording is not evidence),
 * a stated study level and a stated value (numeric amount or benefit text) are
 * required, and a silent effort is left null rather than guessed (CR-17, D012,
 * D013, D065).
 */
import { readFileSync } from "node:fs";

import {
  normalizeWhitespace,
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
import { extractAmount, extractValueText } from "./amount.js";
import { titleMatchesPatterns, type GenericHostConfig } from "./config.js";
import { extractDeadline, statusFor } from "./deadline.js";
import { discoverGenericLinks } from "./discover.js";
import {
  extractCountries,
  extractMerit,
  extractNeed,
  extractStudyCountries,
} from "./eligibility.js";
import { inferAwardType, inferRecurrence } from "./infer.js";
import { extractLevels } from "./levels.js";
import { maskExcludedSentences } from "./mask.js";
import { readGenericPage } from "./page.js";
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

export interface GenericExtractorOptions {
  /** Override the committed country reference; mostly for tests. */
  countries?: CountryIndex | null;
}

/** Prefer the configured content region only when the verifier's full page text contains it. */
function evidenceScope(scoped: string, pageText: string): string {
  const full = normalizeWhitespace(pageText);
  if (full.length === 0) return scoped;
  const region = normalizeWhitespace(scoped);
  if (region.length > 0 && full.includes(region)) return scoped;
  return pageText;
}

export class GenericHtmlExtractor implements Extractor {
  readonly name: string;
  private readonly config: GenericHostConfig;
  private readonly countries: CountryIndex | null;

  constructor(config: GenericHostConfig, options: GenericExtractorOptions = {}) {
    this.config = config;
    this.name = `generic:${config.id}`;
    this.countries = options.countries === undefined ? defaultCountryIndex() : options.countries;
  }

  discover(input: DiscoverInput): readonly string[] {
    return discoverGenericLinks(input.url, input.body, this.config);
  }

  async extract(input: ExtractInput): Promise<ScholarshipExtraction[]> {
    const page = readGenericPage(input.url, input.body, this.config);
    if (!page) return [];
    if (titleMatchesPatterns(page.title, this.config)) return [];

    const text = evidenceScope(page.text, input.pageText);
    const analysed = maskExcludedSentences(text, this.config.sentenceExcludePatterns ?? []);
    const effort = classifyEffort(analysed, { strict: true });

    const levels = extractLevels(analysed);
    if (!levels) return [];

    const amount = extractAmount(analysed);
    const valueText = amount ? null : extractValueText(analysed);
    if (!amount && !valueText) return [];

    const deadline = extractDeadline(analysed, { dayFirst: this.config.dayFirst });
    const countries = extractCountries(analysed, this.countries);
    const study = extractStudyCountries(analysed, this.config.studyCountryRules);
    const merit = extractMerit(analysed);
    const need = extractNeed(analysed);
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
    if (countries.citizenshipNot) {
      evidence["eligibility.citizenship_not_in"] = countries.citizenshipNot.snippet;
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
      countries.citizenshipNot,
      countries.residency,
      study,
      merit,
      need,
    ].filter(Boolean).length;
    const confidence = signals >= 3 ? 0.75 : signals === 2 ? 0.65 : 0.55;

    const candidate = {
      title: page.title,
      summary: page.summary,
      provider_name: this.config.providerName,
      provider_country: this.config.providerCountry,
      provider_url: this.config.providerUrl,
      source_url: page.url,
      apply_url: null,
      award_type: inferAwardType(page.title, analysed),
      amount_min: amount?.min ?? null,
      amount_max: amount?.max ?? null,
      awards_count: null,
      currency: amount?.currency ?? null,
      value_text: valueText?.text ?? null,
      effort: effort ?? null,
      effort_hours_est: null,
      status,
      recurrence: inferRecurrence(analysed),
      next_deadline: deadline.deadline,
      eligibility: {
        levels: [...levels.levels],
        citizenship_in: [...(countries.citizenship?.codes ?? [])],
        citizenship_not_in: [...(countries.citizenshipNot?.codes ?? [])],
        residency_in: [...(countries.residency?.codes ?? [])],
        study_countries: [...(study?.codes ?? [])],
        merit_based: merit ? merit.value : null,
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

export {
  GENERIC_HOST_CONFIGS,
  canonicalHostFor,
  configForUrl,
  isDetailPath,
  isDiscoverablePath,
  isExcludedPath,
  isIndexPath,
  normalizeHost,
  pathMatchesPrefix,
  titleMatchesPatterns,
  type GenericHostConfig,
  type StudyCountryRule,
} from "./config.js";
export { maskExcludedSentences, maskMatches } from "./mask.js";
export { readGenericPage, type GenericPage } from "./page.js";
export { discoverGenericLinks } from "./discover.js";
export { extractAmount, extractValueText, type AmountClaim } from "./amount.js";
export {
  countryCodesFromList,
  extractCountries,
  extractMerit,
  extractNeed,
  extractStudyCountries,
  type BooleanClaim,
  type CountriesResult,
  type CountryClaim,
} from "./eligibility.js";
export {
  extractDeadline,
  splitDeadlineSentences,
  statusFor,
  type DeadlineClaim,
  type DeadlineOptions,
} from "./deadline.js";
export { extractLevels, type LevelClaim } from "./levels.js";
export { inferAwardType, inferRecurrence } from "./infer.js";
