/**
 * Claim checks shared by the evidence verifier.
 *
 * A snippet that exists is not enough: an amount must state its number, a
 * currency column must name the currency the record claims, and a stated text
 * value must be the words its snippet actually uses. Without these checks a
 * record could cite a real sentence and still carry a different figure or
 * value, which is exactly what D012 forbids.
 */
import { normalizeWhitespace } from "@bursary/schema";

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** A word or code token that is not merely part of a longer word. */
function word(source: string): RegExp {
  return new RegExp(`(?<![A-Za-z])(?:${source})(?![A-Za-z])`, "i");
}

/** A currency prefix such as `A$` that must not sit inside `US$` or a word. */
function prefix(symbol: string): RegExp {
  return new RegExp(`(?<![A-Za-z])${escapeRegExp(symbol)}`, "i");
}

function literal(symbol: string): RegExp {
  return new RegExp(escapeRegExp(symbol), "i");
}

const BARE_DOLLAR = /(?<![A-Za-z$])\$/;
const PLAIN_DOLLARS =
  /(?<![A-Za-z])(?<!canadian )(?<!australian )(?<!new zealand )(?<!hong kong )(?<!singapore )(?<!brunei )dollars?\b/i;

/**
 * Tokens that prove one currency. Word and prefixed tokens use letter
 * boundaries so `US$` never proves SGD through `S$`, and `Canadian dollars`
 * does not prove USD through its second word.
 */
const CURRENCY_PATTERNS: Record<string, readonly RegExp[]> = {
  AUD: [word("AUD"), prefix("A$"), word("australian\\s+dollars?")],
  BRL: [word("BRL"), prefix("R$")],
  CAD: [word("CAD"), prefix("C$"), word("canadian\\s+dollars?")],
  CHF: [word("CHF"), word("swiss\\s+francs?")],
  CNY: [word("CNY"), literal("\u00a5")],
  CZK: [word("CZK"), literal("K\u010d")],
  DKK: [word("DKK")],
  EUR: [word("EUR"), literal("\u20ac"), word("euros?")],
  GBP: [word("GBP"), literal("\u00a3"), word("pounds?(?:\\s+sterling)?")],
  HKD: [word("HKD"), prefix("HK$"), word("hong\\s+kong\\s+dollars?")],
  HUF: [word("HUF")],
  INR: [word("INR"), literal("\u20b9")],
  JPY: [word("JPY"), literal("\u00a5")],
  KRW: [word("KRW"), literal("\u20a9")],
  MXN: [word("MXN")],
  NOK: [word("NOK")],
  NZD: [word("NZD"), prefix("NZ$"), word("new\\s+zealand\\s+dollars?")],
  PLN: [word("PLN"), literal("z\u0142")],
  SEK: [word("SEK")],
  SGD: [word("SGD"), prefix("S$"), word("singapore\\s+dollars?")],
  TRY: [word("TRY"), word("TL"), literal("\u20ba")],
  USD: [
    word("USD"),
    prefix("US$"),
    BARE_DOLLAR,
    word("US\\s+dollars?"),
    word("U\\.S\\.\\s+dollars?"),
    word("united\\s+states\\s+dollars?"),
    PLAIN_DOLLARS,
  ],
  ZAR: [word("ZAR")],
};

export function snippetStatesCurrency(snippet: string, currency: string): boolean {
  const patterns = CURRENCY_PATTERNS[currency.toUpperCase()];
  if (!patterns) return false;
  return patterns.some((pattern) => pattern.test(snippet));
}

/** The snippet must contain the stated words, ignoring case and wrapping. */
export function snippetStatesText(snippet: string, valueText: string): boolean {
  const stated = normalizeWhitespace(valueText).toLowerCase();
  if (stated.length === 0) return false;
  return normalizeWhitespace(snippet).toLowerCase().includes(stated);
}

const SCALE_WORDS: readonly (readonly [number, string])[] = [
  [1_000_000_000, "billion"],
  [1_000_000, "million"],
  [1_000, "thousand"],
];

/**
 * Scaled wording for an amount (`1.5 million` for 1,500,000). Only exact
 * quotient forms within the usual 1–999 range count, with optional trailing
 * fractional zeros and an optional plural `s`.
 */
function scaledForms(value: number): RegExp[] {
  const patterns: RegExp[] = [];
  for (const [factor, word] of SCALE_WORDS) {
    const quotient = value / factor;
    if (!Number.isFinite(quotient) || quotient < 1 || quotient >= 1000) continue;
    const fixed = quotient.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
    if (Math.abs(Number.parseFloat(fixed) * factor - value) > 0.0005) continue;
    const [whole, fraction] = fixed.split(".");
    const body =
      fraction === undefined
        ? `${escapeRegExp(whole ?? "")}(?:\\.0+)?`
        : `${escapeRegExp(whole ?? "")}\\.${escapeRegExp(fraction)}0*`;
    patterns.push(new RegExp(`(^|[^0-9])${body}\\s*${word}s?\\b`, "i"));
  }
  return patterns;
}

/** Accept every common thousands style: `1712`, `1,712`, `1 712`, `1'712`, `1.712`, and `1.5 million`. */
export function snippetStatesNumber(snippet: string, value: number): boolean {
  const digits = String(Math.abs(value));
  const grouped = (separator: string): string => digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator);

  const forms = new Set([
    digits,
    grouped(","),
    grouped(", "),
    grouped("'"),
    grouped("."),
    grouped(" "),
  ]);
  const plain = [...forms].some((form) =>
    new RegExp(`(^|[^0-9])${escapeRegExp(form)}([^0-9]|$)`).test(snippet),
  );
  if (plain) return true;
  return scaledForms(Math.abs(value)).some((pattern) => pattern.test(snippet));
}
