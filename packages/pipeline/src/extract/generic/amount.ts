/**
 * Amount and stated-value extraction for the generic reader.
 *
 * A numeric amount must carry a currency token attached to the number
 * (prefix symbol, suffix code or word) and an award cue in its sentence.
 * A range spans two numbers joined by a connector with a range cue. Historical
 * ("to be confirmed"), add-on ("top-up", "will also be awarded"), fee and
 * applicant-cost sentences are refused rather than cleaned up. A page that
 * states no figure may still state a benefit in words (`value_text`).
 */
import { normalizeCurrency } from "../../normalize/currency.js";
import { snippetStatesCurrency, snippetStatesNumber } from "../../verify/claims.js";
import {
  clauseBefore,
  snippetAt,
  splitSentences,
  valueTextClaim,
  type ValueTextClaim,
} from "../text.js";

const HISTORICAL =
  /\bto be confirmed\b|\btbc\b|\byet to be (?:confirmed|announced)\b|\bthis was\b|\bthis is to be\b/i;
const SUPPLEMENT =
  /\bwill also be awarded\b|\balso (?:be )?awarded\b|\bin addition to\b|\btop[- ]?ups?\b|\bsupplementary\b|\bsupplement of\b/i;
const FEE_NOISE =
  /\b(?:application|processing|registration|enrolment|enrollment|visa|sevis|late)\s+fees?\b|\bnon[- ]?refundable\b|\bper\s+credit(?:\s+hour)?\b|\b(?:housing|security)\s+deposit\b/i;
const COST_CUE =
  /\b(?:students?|applicants?|you)\s+(?:will\s+|must\s+|are\s+expected\s+to\s+|should\s+)?pay\b|\bresponsible\s+for\s+(?:paying|the\s+(?:remaining|balance))\b|\b(?:costs?|fees?)\s+(?:are|is)\s+(?:approximately\s+|about\s+)?[$€£¥₹]|\b(?:charged|billed|assessed)\b[^.;]{0,60}[$€£¥₹]/i;

const CURRENCY = "[$€£¥₹]";
// Figures that describe an eligibility ceiling (income, SAI/AGI/NTI) rather
// than an award. Never refuses a bare `income` with no figure beside it.
const INCOME_NOISE = new RegExp(
  [
    // A household/student earning or making a figure, or with an income figure.
    String.raw`\b(?:famil(?:y|ies)|households?|parents?|applicants?|students?)\s+(?:earning|making|with\s+(?:an?\s+)?(?:annual\s+)?(?:family\s+|household\s+)?income|whose\s+(?:family\s+|household\s+)?income)\b[^.;]{0,60}?${CURRENCY}`,
    String.raw`\b(?:famil(?:y|ies)|households?|parents?|students?)\s+(?:earning|making)\s+${CURRENCY}`,
    // Any modified income (including "adjusted gross income", "annual family income")
    // followed by a figure in the same clause.
    String.raw`\b(?:adjusted\s+gross|adjusted|gross|annual|total|family|household|parental|familial)\s+income\b[^.;]{0,60}?${CURRENCY}`,
    // Named income limits/thresholds/caps followed by a figure.
    String.raw`\bincome\s+(?:limits?|thresholds?|caps?)\b[^.;]{0,40}?${CURRENCY}`,
    String.raw`\bincome\s+(?:of|under|over|below|above|at\s+or\s+below|up\s+to|less\s+than|more\s+than)\s+${CURRENCY}`,
    // Aid-index abbreviations (Student Aid Index/SAI/AGI/NTI) followed by a figure.
    String.raw`\b(?:Student\s+Aid\s+Index|SAI|AGI|NTI)\b[^.;]{0,40}?${CURRENCY}`,
    // The figure written before the named income/index term.
    String.raw`${CURRENCY}[^.;]{0,30}?\b(?:net\s+taxable\s+income|taxable\s+income|adjusted\s+gross\s+income|gross\s+income|income\s+limits?|AGI|NTI|SAI|Student\s+Aid\s+Index)\b`,
    String.raw`\b(?:earning|making)\s+${CURRENCY}[^.;]{0,30}?\bor\s+(?:less|more)\b`,
    // A limit stated before the word income.
    String.raw`\b(?:limits?|thresholds?|caps?)\b[^.;]{0,50}?${CURRENCY}[^.;]{0,40}?\bincome\b`,
  ].join("|"),
  "i",
);

const PROMO_NOISE =
  /\b(?:could|can|may|might)\s+win\b|\bwin\b[^.;]{0,40}[$€£¥₹]|\b(?:sweepstakes|raffle|giveaway|promo(?:tion(?:al)?)?|contest)\b/i;

const EXAMPLE_NOISE =
  /\b(?:example|for\s+instance|for\s+example|e\.g\.|suppose|hypothetical|scenario)\b|\b(?:owes?|owed|owing)\b|\bcover\s+the\s+difference\b|\bthe\s+difference\b|\bflat\s+rate\b|\b\d+[\s\-‑–—]?hour\s+rate\b|\brate\s*[:=]\s*[$€£¥₹]|\benrolls?\s+in\s+\d+\s+hours?\b|\b(?:he|she)\s+(?:enrolls?|pays?|owes?|receives?|gets?)\b|\b(?:his|her)\s+(?:tuition|bill|balance|costs?)\b/i;

const ELIGIBILITY_VALUE_NOISE =
  /\b(?:eligible|qualif(?:y|ies|ied))\s+for\s+(?:in[- ]state\s+|resident\s+|a\s+)?(?:tuition|fees?|waiver|stipend|housing|books?|allowance)\b/i;

const AWARD_CUE =
  /\b(?:award(?:ed|s)?|offers?|stipend|scholarship|grant|funding|fund|tuition|fees?|prize|bursary|fellowship|support|allowance|benefit|paid|pays?|receives?|worth|valued|value|covered|covers?|cover|contribution|remuneration|salary|compensation|cash|disbursed|amount|sum)\b/i;

// Provider verbs that state what an award does. Bare nouns such as `Award`
// and `Grant` are excluded so menu labels and programme names never read as verbs.
const STRONG_PROVIDER_VERB =
  /\b(?:offers?|offered|offering|provid(?:es?|ed|ing)|covers?|covered|covering|pays?|paid|paying|funds?|funded|funding|includes?|included|including|supports?|supported|supporting|gives?|given|giving|waives?|waived|waiving|reimburs(?:es?|ed|ing)|awarded)\b/i;
const RATE_BASIS =
  /\b(?:rate|based\s+on|equivalent\s+to|percent|\d+\s*%|cost\s+of|charged|per\s+credit|per\s+hour)\b/i;
const POST_PHRASE_NOUN =
  /^\s+(?:awards?|grants?|programs?|rates?|charges?|authorit(?:y|ies)|assistance|scholarships?|funds?|costs?|expenses?)\b/i;
const PASSIVE_COVERAGE =
  /^\s*(?:(?:is|are|was|were|will\s+be|can\s+be|may\s+be|shall\s+be|remains?)\s+)?(?:fully\s+|completely\s+|entirely\s+)?(?:covered|paid|funded|waived|reimbursed|provided|included)\b/i;

/**
 * Context guard for a stated benefit phrase: refuse labels and caps that name
 * a programme, a rate, a cost definition or an estimated maximum rather than
 * what the award provides (CR-17 live-audit findings).
 */
export function valueContextAllows(
  sentence: string,
  phrase: string,
  at: number,
  length: number,
): boolean {
  const beforeClause = clauseBefore(sentence, at);
  const comma = beforeClause.lastIndexOf(",");
  const before = comma >= 0 ? beforeClause.slice(comma + 1) : beforeClause;
  const after = sentence.slice(at + length);
  const strongVerb = STRONG_PROVIDER_VERB.test(before);
  const passive = PASSIVE_COVERAGE.test(after);
  const rateBasis = RATE_BASIS.test(before);

  // `health maintenance organization` is a provider type, not a benefit;
  // only a benefit phrase such as `maintenance grant` is accepted.
  if (
    /^maintenance\b/i.test(phrase) &&
    (/\bhealth\s+$/i.test(before) || /^\s+organizations?\b/i.test(after))
  ) {
    return false;
  }

  // `adjusted based on actual tuition` explains a calculation or adjustment,
  // not a benefit the award provides.
  if (!strongVerb && /\b(?:adjusted|calculated|determined|based\s+on)\b/i.test(before)) {
    return false;
  }

  // `Tuition Award`, `Housing Authority`, `WUE Tuition Rate`, `fee charges` and
  // similar labels name a thing, unless a provider verb says it pays that rate.
  if (POST_PHRASE_NOUN.test(after) && !passive && !(strongVerb && !rateBasis)) {
    return false;
  }

  // `based on the cost of tuition` defines a cost base rather than a benefit,
  // unless the award is awarded/covered toward it.
  if (/\bcost\s+of\s*$/i.test(before) && !strongVerb && !passive) {
    return false;
  }

  // `up to the full estimated cost of attendance` is an upper limit, not a stated benefit.
  if (
    /\bcost\s+of\s+attendance\b/i.test(phrase) &&
    (/\bestimated\b/i.test(before) || /\bup\s+to\b/i.test(before)) &&
    !strongVerb
  ) {
    return false;
  }

  return true;
}

const MAX_CUE =
  /\b(?:up\s+to|maximum(?:\s+of)?|no\s+more\s+than|at\s+most|max\.?|capped\s+at|whichever\s+is\s+(?:less|lower)|(?:must\s+|shall\s+|may\s+|can\s+|will\s+|should\s+)?not\s+exceed|cannot\s+exceed|not\s+to\s+exceed)\b/i;
const MIN_CUE = /\b(?:minimum(?:\s+of)?|at\s+least|no\s+less\s+than|starting\s+at)\b/i;

const NUMBER =
  /(?<![\dA-Za-z])(?:\d{1,3}(?:[,\u00a0\u202f' ]\d{3})+|\d+)(?:\.\d+)?(?![0-9A-Za-z])/g;
const SCALE_AFTER = /^\s*(thousand|million|billion)\b/i;
const SCALE_FACTORS: Record<string, number> = {
  thousand: 1_000,
  million: 1_000_000,
  billion: 1_000_000_000,
};

const PREFIX_SYMBOL = /((?:US|C|A|S|HK|NZ|R)\$|[$€£¥₹₩₺₽₪]|zł|Kč)\s*$/i;

const SUFFIX_ISO = /^\s*([A-Z]{3})\b/;
const SUFFIX_WORD =
  /^\s*(canadian\s+dollars?|australian\s+dollars?|new\s+zealand\s+dollars?|singapore\s+dollars?|hong\s+kong\s+dollars?|us\s+dollars?|u\.s\.\s+dollars?|united\s+states\s+dollars?|pounds?(?:\s+sterling)?|euros?|dollars?|yen|won|rupees?|francs?|z[lł]oty|koruna|forint|lira|rand|reais|ringgit|baht|dirhams?|riyals?|shekels?)/i;

const QUALIFIED_DOLLARS: readonly [RegExp, string][] = [
  [/^canadian/i, "CAD"],
  [/^australian/i, "AUD"],
  [/^new\s+zealand/i, "NZD"],
  [/^singapore/i, "SGD"],
  [/^hong\s+kong/i, "HKD"],
  [/^(?:us|u\.s\.|united\s+states)/i, "USD"],
];

const PREFIX_MAP: Record<string, string> = {
  us$: "USD",
  c$: "CAD",
  a$: "AUD",
  s$: "SGD",
  hk$: "HKD",
  nz$: "NZD",
  r$: "BRL",
  "€": "EUR",
  "£": "GBP",
  "¥": "JPY",
  "₹": "INR",
  "₩": "KRW",
  "₺": "TRY",
  "₽": "RUB",
  "₪": "ILS",
  zł: "PLN",
  kč: "CZK",
};

export interface AmountClaim {
  min: number | null;
  max: number | null;
  currency: string;
  snippet: string;
}

interface Atom {
  value: number;
  currency: string | null;
  start: number;
  end: number;
}

function prefixCurrency(raw: string): { code: string | null; bareDollar: boolean } {
  const lower = raw.toLowerCase();
  if (lower === "$") return { code: "USD", bareDollar: true };
  const mapped = PREFIX_MAP[lower];
  if (mapped) return { code: mapped, bareDollar: false };
  if (/^[A-Z]{3}$/.test(raw)) {
    const code = normalizeCurrency(raw);
    if (code === raw) return { code, bareDollar: false };
  }
  return { code: null, bareDollar: false };
}

function wordCurrency(word: string): string | null {
  const lower = word.toLowerCase();
  for (const [pattern, code] of QUALIFIED_DOLLARS) {
    if (pattern.test(lower)) return code;
  }
  if (/^pounds?\s+sterling$/.test(lower) || /^pounds?$/.test(lower)) return "GBP";
  if (/^euros?$/.test(lower)) return "EUR";
  if (/^dollars?$/.test(lower)) return "USD";
  if (/^yen$/.test(lower)) return "JPY";
  if (/^won$/.test(lower)) return "KRW";
  if (/^rupees?$/.test(lower)) return "INR";
  if (/^francs?$/.test(lower)) return "CHF";
  if (/^(?:zloty|złoty)$/.test(lower)) return "PLN";
  if (/^koruna$/.test(lower)) return "CZK";
  if (/^forint$/.test(lower)) return "HUF";
  if (/^lira$/.test(lower)) return "TRY";
  if (/^rand$/.test(lower)) return "ZAR";
  if (/^reais$/.test(lower)) return "BRL";
  if (/^ringgit$/.test(lower)) return "MYR";
  if (/^baht$/.test(lower)) return "THB";
  if (/^dirhams?$/.test(lower)) return "AED";
  if (/^riyals?$/.test(lower)) return "SAR";
  if (/^shekels?$/.test(lower)) return "ILS";
  return null;
}

function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/[,\u00a0\u202f' ]/g, "");
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function scanAtoms(sentence: string): Atom[] {
  const atoms: Atom[] = [];
  NUMBER.lastIndex = 0;
  for (const match of sentence.matchAll(NUMBER)) {
    if (match.index === undefined) continue;
    const base = parseNumber(match[0]);
    if (base === null) continue;

    const numberEnd = match.index + match[0].length;
    const scaleMatch = SCALE_AFTER.exec(sentence.slice(numberEnd));
    const factor = scaleMatch ? SCALE_FACTORS[(scaleMatch[1] ?? "").toLowerCase()] : undefined;
    const value = base * (factor ?? 1);
    if (!Number.isFinite(value) || value < 0 || value > 10_000_000) continue;
    const afterNumber = numberEnd + (scaleMatch?.[0].length ?? 0);

    const window = sentence.slice(Math.max(0, match.index - 10), match.index);
    let prefix: { code: string | null; bareDollar: boolean } = { code: null, bareDollar: false };
    let start = match.index;
    const symbol = PREFIX_SYMBOL.exec(window);
    if (symbol) {
      const rawSymbol = symbol[1] ?? "";
      const parsed = prefixCurrency(rawSymbol);
      if (parsed.code !== null) {
        prefix = parsed;
        start = match.index - symbol[0].length;
      }
    } else {
      const codeMatch = /(?:^|[^A-Za-z])([A-Z]{3})\s*$/.exec(window);
      const rawCode = codeMatch?.[1] ?? "";
      if (rawCode.length > 0) {
        const parsed = prefixCurrency(rawCode);
        if (parsed.code !== null) {
          prefix = parsed;
          const offset = window.lastIndexOf(rawCode);
          start = match.index - window.length + offset;
        }
      }
    }

    let suffixCode: string | null = null;
    let end = afterNumber;
    const rest = sentence.slice(afterNumber);
    const iso = SUFFIX_ISO.exec(rest);
    if (iso) {
      const raw = iso[1] ?? "";
      if (normalizeCurrency(raw) === raw) {
        suffixCode = raw;
        end = afterNumber + iso[0].length;
      }
    }
    if (suffixCode === null) {
      const wordMatch = SUFFIX_WORD.exec(rest);
      const word = wordMatch?.[1] ?? "";
      if (word.length > 0) {
        const resolved = wordCurrency(word);
        if (resolved !== null) {
          // `C$5,000 dollars` keeps the explicit prefixed currency; a bare
          // `$` yields USD exactly like plain `dollars`.
          suffixCode =
            resolved === "USD" && prefix.code !== null && !prefix.bareDollar
              ? prefix.code
              : resolved;
          end = afterNumber + wordMatch![0].length;
        }
      }
    }

    let currency: string | null;
    if (prefix.code !== null && suffixCode !== null) {
      if (prefix.code === suffixCode) currency = prefix.code;
      else if (prefix.bareDollar) currency = suffixCode;
      else continue;
    } else {
      currency = prefix.code ?? suffixCode;
    }

    atoms.push({ value, currency, start, end });
  }
  return atoms;
}

const RANGE_CONNECTOR = /^(?:-|–|—|to|through|and)$/i;

function rangeConnector(sentence: string, left: Atom, right: Atom): boolean {
  const between = sentence.slice(left.end, right.start).trim();
  if (!RANGE_CONNECTOR.test(between)) return false;
  if (/^and$/i.test(between)) {
    return /\b(?:between|from|range)\b/i.test(sentence);
  }
  return true;
}

function amountCueClaim(
  sentence: string,
  atom: Atom,
): { min: number | null; max: number | null } | null {
  const hasMax = MAX_CUE.test(sentence);
  const hasMin = MIN_CUE.test(sentence);
  if (hasMax && hasMin) return null;
  if (hasMax) return { min: null, max: atom.value };
  if (hasMin) return { min: atom.value, max: null };
  return { min: atom.value, max: atom.value };
}

type AmountCue = "min" | "max";

function nearestCue(sentence: string, atom: Atom, atoms: readonly Atom[]): AmountCue | null {
  const index = atoms.indexOf(atom);
  if (index < 0) return null;
  const prev = atoms[index - 1];
  const next = atoms[index + 1];
  const beforeStart = prev ? prev.end : 0;
  const afterEnd = next ? next.start : sentence.length;
  const before = sentence.slice(beforeStart, atom.start);
  const after = sentence.slice(atom.end, afterEnd);

  let bestCue: AmountCue | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  const consider = (pattern: RegExp, cue: AmountCue, source: string, isBefore: boolean): void => {
    const rx = new RegExp(pattern.source, `${pattern.flags.replace(/[gy]/g, "")}g`);
    for (const match of source.matchAll(rx)) {
      const at = match.index ?? 0;
      const distance = isBefore ? atom.start - (beforeStart + at + match[0].length) : at;
      if (distance < 0 || distance >= bestDistance) continue;
      bestCue = cue;
      bestDistance = distance;
    }
  };
  consider(MIN_CUE, "min", before, true);
  consider(MAX_CUE, "max", before, true);
  consider(MIN_CUE, "min", after, false);
  consider(MAX_CUE, "max", after, false);
  return bestCue;
}

function snippetProves(
  snippet: string,
  currency: string,
  values: readonly (number | null)[],
): boolean {
  if (!snippetStatesCurrency(snippet, currency)) return false;
  return values.every((value) => value === null || snippetStatesNumber(snippet, value));
}

export function extractAmount(text: string): AmountClaim | null {
  for (const sentence of splitSentences(text)) {
    if (HISTORICAL.test(sentence.text)) continue;
    if (SUPPLEMENT.test(sentence.text)) continue;
    if (FEE_NOISE.test(sentence.text)) continue;
    if (COST_CUE.test(sentence.text)) continue;
    if (INCOME_NOISE.test(sentence.text)) continue;
    if (PROMO_NOISE.test(sentence.text)) continue;
    if (EXAMPLE_NOISE.test(sentence.text)) continue;
    if (!AWARD_CUE.test(sentence.text)) continue;

    const atoms = scanAtoms(sentence.text);
    const money = atoms.filter(
      (atom): atom is Atom & { currency: string } => atom.currency !== null,
    );
    if (money.length === 0 || money.length > 2) continue;

    if (money.length === 2) {
      const first = money[0];
      const second = money[1];
      if (!first || !second || first.currency !== second.currency) continue;
      const firstCue = nearestCue(sentence.text, first, atoms);
      const secondCue = nearestCue(sentence.text, second, atoms);
      let min: number;
      let max: number;
      if (
        (firstCue === "min" && secondCue === "max") ||
        (firstCue === "max" && secondCue === "min")
      ) {
        const minAtom = firstCue === "min" ? first : second;
        const maxAtom = firstCue === "max" ? first : second;
        if (minAtom.value > maxAtom.value) continue;
        min = minAtom.value;
        max = maxAtom.value;
      } else if (rangeConnector(sentence.text, first, second)) {
        min = Math.min(first.value, second.value);
        max = Math.max(first.value, second.value);
      } else {
        continue;
      }
      if (max <= 0) continue;
      const currency = first.currency;
      const snippet = snippetAt(text, sentence.start + first.start, second.end - first.start);
      if (!snippetProves(snippet, currency, [min, max])) continue;
      return { min, max, currency, snippet };
    }

    const single = money[0];
    if (!single) continue;
    const index = atoms.indexOf(single);
    const neighbours = [atoms[index - 1], atoms[index + 1]].filter(
      (atom): atom is Atom => atom !== undefined && atom.currency === null,
    );
    for (const neighbour of neighbours) {
      const [left, right] =
        single.start < neighbour.start ? [single, neighbour] : [neighbour, single];
      if (!rangeConnector(sentence.text, left, right)) continue;
      const min = Math.min(left.value, right.value);
      const max = Math.max(left.value, right.value);
      if (max <= 0) continue;
      const currency = single.currency;
      const snippet = snippetAt(text, sentence.start + left.start, right.end - left.start);
      if (!snippetProves(snippet, currency, [min, max])) continue;
      return { min, max, currency, snippet };
    }

    if (single.value <= 0) continue;
    const bounds = amountCueClaim(sentence.text, single);
    if (!bounds) continue;
    if (bounds.min === 0 && bounds.max === 0) continue;
    const snippet = snippetAt(text, sentence.start + single.start, single.end - single.start);
    if (!snippetProves(snippet, single.currency, [bounds.min, bounds.max])) continue;
    return { ...bounds, currency: single.currency, snippet };
  }
  return null;
}

/** A stated non-numeric benefit phrase, refusing historical, add-on and fee wording. */
export function extractValueText(text: string): ValueTextClaim | null {
  return valueTextClaim(
    text,
    (sentence) =>
      HISTORICAL.test(sentence) ||
      SUPPLEMENT.test(sentence) ||
      FEE_NOISE.test(sentence) ||
      COST_CUE.test(sentence) ||
      PROMO_NOISE.test(sentence) ||
      ELIGIBILITY_VALUE_NOISE.test(sentence),
    valueContextAllows,
  );
}
