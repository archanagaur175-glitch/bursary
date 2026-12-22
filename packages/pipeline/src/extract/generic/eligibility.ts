/**
 * Eligibility extraction for the generic evidence-backed reader.
 *
 * Citizenship, residency and exclusions are claimed only from sentences that
 * state them, with a verbatim snippet. A country list is accepted only when
 * every part resolves against the committed ISO reference or a documented
 * alias/demonym; otherwise the field stays unknown. Conflicting sets for one
 * category reconcile to their common superset or stay unknown. Study countries
 * come only from per-host rules and merit/need only from the page's wording.
 */
import type { CountryIndex } from "../../normalize/country.js";
import { normalizeCountry } from "../../normalize/country.js";
import { matchKey } from "../../normalize/key.js";
import { snippetAt, splitSentences } from "../text.js";
import type { StudyCountryRule } from "./config.js";

export interface CountryClaim {
  codes: readonly string[];
  snippet: string;
}

export interface BooleanClaim {
  value: boolean;
  snippet: string;
}

const COUNTRY_ALIASES: Record<string, string> = {
  "people s republic of china": "CN",
  prc: "CN",
  "republic of china": "TW",
  "taiwan roc": "TW",
  "u s a": "US",
  "great britain": "GB",
  "south korea": "KR",
  "north korea": "KP",
};

const DEMONYMS: Record<string, string> = {
  american: "US",
  us: "US",
  "u s": "US",
  british: "GB",
  uk: "GB",
  "u k": "GB",
  english: "GB",
  scottish: "GB",
  welsh: "GB",
  "northern irish": "GB",
  canadian: "CA",
  australian: "AU",
  "new zealander": "NZ",
  irish: "IE",
  german: "DE",
  french: "FR",
  italian: "IT",
  spanish: "ES",
  portuguese: "PT",
  dutch: "NL",
  belgian: "BE",
  swiss: "CH",
  austrian: "AT",
  greek: "GR",
  polish: "PL",
  czech: "CZ",
  hungarian: "HU",
  romanian: "RO",
  bulgarian: "BG",
  croatian: "HR",
  serbian: "RS",
  slovak: "SK",
  slovenian: "SI",
  russian: "RU",
  ukrainian: "UA",
  turkish: "TR",
  israeli: "IL",
  chinese: "CN",
  "hong kong": "HK",
  taiwanese: "TW",
  japanese: "JP",
  korean: "KR",
  "south korean": "KR",
  indian: "IN",
  pakistani: "PK",
  bangladeshi: "BD",
  "sri lankan": "LK",
  nepali: "NP",
  vietnamese: "VN",
  thai: "TH",
  indonesian: "ID",
  malaysian: "MY",
  singaporean: "SG",
  filipino: "PH",
  mexican: "MX",
  brazilian: "BR",
  argentinian: "AR",
  argentine: "AR",
  chilean: "CL",
  colombian: "CO",
  peruvian: "PE",
  nigerian: "NG",
  ghanaian: "GH",
  kenyan: "KE",
  ethiopian: "ET",
  "south african": "ZA",
  egyptian: "EG",
  moroccan: "MA",
  tunisian: "TN",
  saudi: "SA",
  emirati: "AE",
  jordanian: "JO",
  lebanese: "LB",
  iraqi: "IQ",
  iranian: "IR",
};

function hasCode(code: string, index: CountryIndex): boolean {
  return index.lookup.get(code.toLowerCase()) === code;
}

const AMBIGUOUS_PLACES = new Set(["georgia"]);

function resolvePlace(raw: string, index: CountryIndex): string | null {
  const key = matchKey(raw);
  if (key.length === 0 || AMBIGUOUS_PLACES.has(key)) return null;
  for (const candidate of [COUNTRY_ALIASES[key], DEMONYMS[key]]) {
    if (candidate !== undefined) return hasCode(candidate, index) ? candidate : null;
  }
  const normalized = normalizeCountry(raw, index);
  return normalized !== null && hasCode(normalized, index) ? normalized : null;
}

/** Trim trailing clauses and a leading article from a captured place list. */
function cleanPlaceList(raw: string): string {
  return raw
    .replace(
      /\s+(?:who|which|that|whose|applying|at\s+the\s+time|with|without|for|in|on|at|from|unless|but|however|must|may|can|will|should|are|is|were|was)\b.*$/i,
      "",
    )
    .replace(/^(?:the\s+)+/i, "")
    .replace(/[().,;]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Resolve a list such as `Kenya, Uganda and Tanzania` to sorted ISO codes.
 * The whole string is tried first so names containing `and` (Trinidad and
 * Tobago) survive; otherwise every split part must resolve, or null.
 */
export function countryCodesFromList(raw: string, index: CountryIndex | null): string[] | null {
  if (index === null) return null;
  const cleaned = cleanPlaceList(raw);
  if (cleaned.length === 0) return null;

  const whole = resolvePlace(cleaned, index);
  if (whole !== null) return [whole];

  const parts = cleaned
    .split(/\s*(?:,|;|&|\band\b|\bor\b)\s*/i)
    .map((part) => cleanPlaceList(part))
    .filter((part) => part.length > 0);
  if (parts.length <= 1) return null;

  const codes = new Set<string>();
  for (const part of parts) {
    const code = resolvePlace(part, index);
    if (code === null) return null;
    codes.add(code);
  }
  return [...codes].sort();
}

const NAMED_PLACE_SOURCE = "((?:[A-Z][A-Za-z.'-]*)(?:\\s+(?:of|the|and|&|[A-Z][A-Za-z.'-]*)){0,5})";
const NAMED_CITIZENS = new RegExp(`\\b${NAMED_PLACE_SOURCE}\\s+(?:citizens?|nationals?)\\b`, "g");
const NAMED_RESIDENTS = new RegExp(
  `\\b${NAMED_PLACE_SOURCE}\\s+(?:(?:lawful|permanent)\\s+)*residents?\\b`,
  "g",
);

const NEG_CUE_BEFORE =
  /(?:not\s+(?:open|available|eligible)\s+to|ineligible|unavailable|excluding|except(?:ing)?|does\s+not\s+(?:accept|cover|support)|cannot\s+accept|\bnot\b(?!\s+only)|non-?)[^.;]{0,25}$/i;
const NEG_CUE_AFTER =
  /^\s*(?:(?:are|is|will\s+be|may\s+be|must\s+be)\s+not\s+(?:eligible|accepted|permitted|considered)|(?:are|is)\s+ineligible|may\s+not\s+apply|cannot\s+apply)/i;

const NEG_CITIZENSHIP_OF_AFTER =
  /\b(?:citizens?|nationals?)\s+(?:of|from)\s+([^.;]{2,220}?)\s+(?:are|is)\s+(?:not\s+eligible|ineligible|not\s+(?:accepted|permitted|considered))/i;
const NEG_OF =
  /\b(?:not\s+(?:open|available|eligible)\s+to|ineligible|unavailable|excluding|except(?:ing)?|does\s+not\s+(?:accept|cover|support)|cannot\s+accept)\s+(?:(?:students?|applicants?|people|candidates?)\s+)?(?:(?:who\s+are|who\s+hold)\s+)?(?:(?:citizens?|nationals?)\s+)?(?:of|from)\s+([^.;]{2,220})/i;

const COMBINED_OF =
  /\b(?:citizens?|nationals?)\s+of\s+([^.;]{2,160}?)\s+(?:and|or)\s+(?:lawful\s+)?permanent\s+residents?\b/i;
const COMBINED_NAMED = new RegExp(
  `\\b${NAMED_PLACE_SOURCE}\\s+(?:citizens?|nationals?)\\s+(?:and|or)\\s+(?:lawful\\s+)?permanent\\s+residents?\\b`,
);

const CITIZENSHIP_OF = /\b(?:citizens?|nationals?)\s+(?:of|from)\s+([^.;]{2,220})/i;
const RESIDENCY_OF =
  /\b(?:(?:permanent|lawful)\s+)?residents?\s+(?:of|in)\s+([^.;]{2,220})|\bresiding\s+in\s+([^.;]{2,220})/i;
function matchClaim(
  text: string,
  start: number,
  length: number,
  raw: string,
  index: CountryIndex,
): CountryClaim | null {
  const codes = countryCodesFromList(raw, index);
  if (codes === null || codes.length === 0) return null;
  return { codes, snippet: snippetAt(text, start, length) };
}

function scanNamed(
  text: string,
  sentenceStart: number,
  sentence: string,
  pattern: RegExp,
  index: CountryIndex,
): { positive: CountryClaim[]; negative: CountryClaim[] } {
  const positive: CountryClaim[] = [];
  const negative: CountryClaim[] = [];
  for (const match of sentence.matchAll(pattern)) {
    if (match.index === undefined) continue;
    const raw = match[1] ?? "";
    const before = sentence.slice(0, match.index);
    const after = sentence.slice(match.index + match[0].length);
    const negativeCue = NEG_CUE_BEFORE.test(before) || NEG_CUE_AFTER.test(after);
    const claim = matchClaim(text, sentenceStart + match.index, match[0].length, raw, index);
    if (claim === null) continue;
    if (negativeCue) negative.push(claim);
    else positive.push(claim);
  }
  return { positive, negative };
}

function mergeExclusions(claims: readonly CountryClaim[]): CountryClaim | null {
  if (claims.length === 0) return null;
  const codes = new Set<string>();
  for (const claim of claims) {
    for (const code of claim.codes) codes.add(code);
  }
  const first = claims[0];
  if (!first) return null;
  return { codes: [...codes].sort(), snippet: first.snippet };
}

function sameCodes(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((code) => right.includes(code));
}

function reconcile(claims: readonly CountryClaim[]): CountryClaim | null {
  const unique: CountryClaim[] = [];
  for (const claim of claims) {
    if (!unique.some((other) => sameCodes(other.codes, claim.codes))) unique.push(claim);
  }
  if (unique.length === 0) return null;
  if (unique.length === 1) return unique[0] ?? null;
  const superset = unique.find((claim) =>
    unique.every(
      (other) => other === claim || other.codes.every((code) => claim.codes.includes(code)),
    ),
  );
  return superset ?? null;
}

export interface CountriesResult {
  citizenship: CountryClaim | null;
  residency: CountryClaim | null;
  citizenshipNot: CountryClaim | null;
}

export function extractCountries(text: string, index: CountryIndex | null): CountriesResult {
  const empty: CountriesResult = { citizenship: null, residency: null, citizenshipNot: null };
  if (index === null) return empty;

  const citizenshipClaims: CountryClaim[] = [];
  const residencyClaims: CountryClaim[] = [];
  const exclusionClaims: CountryClaim[] = [];

  for (const sentence of splitSentences(text)) {
    const sentenceText = sentence.text;
    const start = sentence.start;

    // Exclusions first: a negated sentence never also states a positive claim.
    let excluded = false;

    const negOfAfter = NEG_CITIZENSHIP_OF_AFTER.exec(sentenceText);
    if (negOfAfter?.index !== undefined) {
      const claim = matchClaim(
        text,
        start + negOfAfter.index,
        negOfAfter[0].length,
        negOfAfter[1] ?? "",
        index,
      );
      if (claim) {
        exclusionClaims.push(claim);
        excluded = true;
      }
    }

    if (!excluded) {
      const namedCitizens = scanNamed(text, start, sentenceText, NAMED_CITIZENS, index);
      exclusionClaims.push(...namedCitizens.negative);
      if (namedCitizens.negative.length > 0) excluded = true;
    }

    if (!excluded) {
      const negOf = NEG_OF.exec(sentenceText);
      if (negOf?.index !== undefined) {
        const claim = matchClaim(text, start + negOf.index, negOf[0].length, negOf[1] ?? "", index);
        if (claim) {
          exclusionClaims.push(claim);
          excluded = true;
        }
      }
    }

    if (excluded) continue;

    // Combined phrasing: "<country> citizens and permanent residents".
    const combinedOf = COMBINED_OF.exec(sentenceText);
    if (combinedOf?.index !== undefined) {
      const claim = matchClaim(
        text,
        start + combinedOf.index,
        combinedOf[0].length,
        combinedOf[1] ?? "",
        index,
      );
      if (claim) {
        citizenshipClaims.push(claim);
        residencyClaims.push(claim);
        continue;
      }
    }
    const combinedNamed = COMBINED_NAMED.exec(sentenceText);
    if (combinedNamed?.index !== undefined) {
      const claim = matchClaim(
        text,
        start + combinedNamed.index,
        combinedNamed[0].length,
        combinedNamed[1] ?? "",
        index,
      );
      if (claim) {
        citizenshipClaims.push(claim);
        residencyClaims.push(claim);
        continue;
      }
    }

    // Citizenship: "citizens of X" wins over a named demonym in one sentence.
    let sentenceCitizenship = false;
    const citizenshipOf = CITIZENSHIP_OF.exec(sentenceText);
    if (citizenshipOf?.index !== undefined) {
      const claim = matchClaim(
        text,
        start + citizenshipOf.index,
        citizenshipOf[0].length,
        citizenshipOf[1] ?? "",
        index,
      );
      if (claim) {
        citizenshipClaims.push(claim);
        sentenceCitizenship = true;
      }
    }
    if (!sentenceCitizenship) {
      const namedCitizens = scanNamed(text, start, sentenceText, NAMED_CITIZENS, index);
      citizenshipClaims.push(...namedCitizens.positive);
    }

    // Residency: explicit "residents of X" first, then "<country> residents".
    const residencyOf = RESIDENCY_OF.exec(sentenceText);
    if (
      residencyOf?.index !== undefined &&
      !NEG_CUE_BEFORE.test(sentenceText.slice(0, residencyOf.index))
    ) {
      const claim = matchClaim(
        text,
        start + residencyOf.index,
        residencyOf[0].length,
        residencyOf[1] ?? residencyOf[2] ?? "",
        index,
      );
      if (claim) residencyClaims.push(claim);
    } else {
      const namedResidents = scanNamed(text, start, sentenceText, NAMED_RESIDENTS, index);
      residencyClaims.push(...namedResidents.positive);
    }
  }

  return {
    citizenship: reconcile(citizenshipClaims),
    residency: reconcile(residencyClaims),
    citizenshipNot: mergeExclusions(exclusionClaims),
  };
}

function execRule(pattern: RegExp, text: string): RegExpExecArray | null {
  const safe = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ""));
  return safe.exec(text);
}

export function extractStudyCountries(
  text: string,
  rules: readonly StudyCountryRule[] | undefined,
): CountryClaim | null {
  if (!rules || rules.length === 0) return null;
  const found: Array<{ code: string; index: number; length: number; matched: string }> = [];
  for (const rule of rules) {
    const match = execRule(rule.pattern, text);
    if (match?.index === undefined) continue;
    found.push({ code: rule.code, index: match.index, length: match[0].length, matched: match[0] });
  }
  if (found.length === 0) return null;
  found.sort((left, right) => left.index - right.index);
  const first = found[0];
  if (!first) return null;
  const snippet = snippetAt(text, first.index, first.length);
  const codes = new Set<string>();
  for (const entry of found) {
    if (snippet.toLowerCase().includes(entry.matched.toLowerCase())) codes.add(entry.code);
  }
  if (codes.size === 0) return null;
  return { codes: [...codes].sort(), snippet };
}

const MERIT_NEGATIVE =
  /\b(?:not|no)\s+(?:based\s+on\s+|awarded\s+(?:on\s+|by\s+)?|granted\s+(?:on\s+|by\s+)?|selected\s+(?:on\s+|by\s+)?|determined\s+(?:by\s+|on\s+)?|consider(?:ed|s)?\s+)(?:academic\s+)?merit\b|\bneed[- ]based\s+only\b|\bno\s+(?:academic\s+)?merit\s+(?:requirement|criteria|criterion)\b|\bmerit\s+is\s+not\s+(?:a\s+factor|considered|required|taken\s+into\s+account)\b/i;
const MERIT_POSITIVE =
  /\bmerit[- ]based\b|\bacademic\s+merit\b|\bacademic\s+excellence\b|\boutstanding\s+academic\b|\bmerit\b/i;
const NEED_NEGATIVE =
  /\b(?:not|no)\s+(?:based\s+on\s+|awarded\s+(?:on\s+|by\s+)?|granted\s+(?:on\s+|by\s+)?|determined\s+(?:by\s+|on\s+)?|consider(?:ed|s)?\s+)financial\s+need\b|\bfinancial\s+status\b[^.]{0,80}\bnot\s+(?:taken\s+into\s+account|considered)\b|\bmerit[- ]based\s+only\b|\bneed\s+is\s+not\s+(?:a\s+factor|considered|required|taken\s+into\s+account)\b|\bno\s+(?:demonstrated\s+)?financial\s+need\s+(?:requirement|required)\b|\bno\s+(?:family\s+|household\s+|parental\s+)?income\s+(?:limits?|requirements?|thresholds?|criteria|restrictions?)\b/i;
const NEED_POSITIVE =
  /\bfinancial\s+need\b|\bunable\s+to\s+afford\b|\bfinancial\s+hardship\b|\bneed[- ]based\b|\bdemonstrated\s+need\b|\bfamily(?:['’]s)?\s+(?:income|contribution)\b|\bhousehold(?:['’]s)?\s+(?:income|contribution)\b|\bincome\s+(?:limits?|thresholds?|criteria)\b/i;

const BREADCRUMB = /^\s*Breadcrumb\b/i;

function maskUppercaseMerit(sentence: string): string {
  return sentence.replace(/\bMERIT\b(?![\s-]*BASED\b)/g, (match) => " ".repeat(match.length));
}

function flagClaim(
  text: string,
  negative: RegExp,
  positive: RegExp,
  transform?: (sentence: string) => string,
): BooleanClaim | null {
  const negate = new RegExp(negative.source, negative.flags.replace(/[gy]/g, ""));
  const affirm = new RegExp(positive.source, positive.flags.replace(/[gy]/g, ""));
  let positiveClaim: BooleanClaim | null = null;

  for (const sentence of splitSentences(text)) {
    if (BREADCRUMB.test(sentence.text)) continue;
    const candidate = transform ? transform(sentence.text) : sentence.text;
    const against = negate.exec(candidate);
    if (against?.index !== undefined) {
      return {
        value: false,
        snippet: snippetAt(text, sentence.start + against.index, against[0].length),
      };
    }
    if (positiveClaim === null) {
      const forIt = affirm.exec(candidate);
      if (forIt?.index !== undefined) {
        positiveClaim = {
          value: true,
          snippet: snippetAt(text, sentence.start + forIt.index, forIt[0].length),
        };
      }
    }
  }
  return positiveClaim;
}

export function extractMerit(text: string): BooleanClaim | null {
  return flagClaim(text, MERIT_NEGATIVE, MERIT_POSITIVE, maskUppercaseMerit);
}

export function extractNeed(text: string): BooleanClaim | null {
  return flagClaim(text, NEED_NEGATIVE, NEED_POSITIVE);
}
