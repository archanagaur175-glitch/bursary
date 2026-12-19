/**
 * Deterministic extractor for the DAAD scholarship database.
 *
 * It reads only the fetched detail page: every claim carries a verbatim snippet
 * cut from visible page text, a stated level and a stated value are required,
 * and a silent effort is left null rather than guessed (CR-17, D012, D013,
 * D065). Deadlines are left null because the detail pages do not state them.
 */
import {
  scholarshipExtractionSchema,
  type EvidenceMap,
  type ScholarshipExtraction,
} from "@bursary/schema";

import { extractDisciplines, extractInstitutions } from "./catalog.js";
import { discoverDaadLinks } from "./discover.js";
import {
  extractAmount,
  extractEffort,
  extractLanguage,
  extractLevels,
  extractValueText,
  inferAwardType,
  inferRecurrence,
} from "./fields.js";
import { readDaadPage } from "./page.js";
import type { DiscoverInput, ExtractInput, Extractor } from "../types.js";

export class DaadExtractor implements Extractor {
  readonly name = "daad";

  discover(input: DiscoverInput): readonly string[] {
    return discoverDaadLinks(input.url, input.body);
  }

  async extract(input: ExtractInput): Promise<ScholarshipExtraction[]> {
    const page = readDaadPage(input.url, input.body);
    if (!page) return [];

    const effort = extractEffort(page.sections);

    const levels = extractLevels(page.titleRaw, page.sections);
    if (!levels) return [];

    const amount = extractAmount(page.sections);
    const valueText = amount ? null : extractValueText(page.sections);
    if (!amount && !valueText) return [];

    const language = extractLanguage(page.sections);
    const disciplines = extractDisciplines(page);
    const institutions = extractInstitutions(page);

    const evidence: EvidenceMap = {
      "eligibility.levels": levels.snippet,
    };

    if (amount) {
      evidence.amount_min = amount.snippet;
      evidence.amount_max = amount.snippet;
      evidence.currency = amount.snippet;
    }
    if (valueText) evidence.value_text = valueText.snippet;
    if (language) evidence["eligibility.language"] = language.snippet;
    if (disciplines) evidence["eligibility.disciplines"] = disciplines.snippet;
    if (institutions) evidence["eligibility.institutions"] = institutions.snippet;

    const signals = [amount ?? valueText, language, disciplines, institutions].filter(
      Boolean,
    ).length;
    const confidence = signals >= 3 ? 0.75 : signals === 2 ? 0.65 : 0.55;
    const disciplineNames = disciplines?.statedNames.length
      ? disciplines.statedNames
      : (disciplines?.names ?? []);

    const candidate = {
      title: page.title,
      summary: page.summary,
      provider_name: "German Academic Exchange Service (DAAD)",
      provider_country: "DE",
      provider_url: "https://www.daad.de",
      source_url: page.url,
      apply_url: null,
      award_type: inferAwardType(page.title),
      amount_min: amount?.amount ?? null,
      amount_max: amount?.amount ?? null,
      awards_count: null,
      currency: amount?.currency ?? null,
      value_text: valueText?.text ?? null,
      effort: effort ?? null,
      effort_hours_est: null,
      status: "active",
      recurrence: inferRecurrence(page.text),
      next_deadline: null,
      eligibility: {
        levels: [...levels.levels],
        language: [...(language?.codes ?? [])],
        disciplines: disciplineNames,
        institutions: [...(institutions?.names ?? [])],
      },
      evidence: evidence as Record<string, string>,
      confidence,
      last_verified_at: null,
    };

    const parsed = scholarshipExtractionSchema.safeParse(candidate);
    return parsed.success ? [parsed.data] : [];
  }
}

export { discoverDaadLinks } from "./discover.js";
export { decodeDaadEntities, readDaadPage, type DaadPage, type DaadSection } from "./page.js";
