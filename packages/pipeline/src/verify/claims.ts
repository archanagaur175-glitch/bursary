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

const CURRENCY_TOKENS: Record<string, string[]> = {
  AUD: ["AUD", "A$"],
  BRL: ["BRL", "R$"],
  CAD: ["CAD", "C$"],
  CHF: ["CHF"],
  CNY: ["CNY", "\u00a5"],
  CZK: ["CZK", "K\u010d"],
  DKK: ["DKK"],
  EUR: ["EUR", "\u20ac", "euro", "euros"],
  GBP: ["GBP", "\u00a3"],
  HKD: ["HKD", "HK$"],
  HUF: ["HUF"],
  INR: ["INR", "\u20b9"],
  JPY: ["JPY", "\u00a5"],
  KRW: ["KRW", "\u20a9"],
  MXN: ["MXN"],
  NOK: ["NOK"],
  NZD: ["NZD", "NZ$"],
  PLN: ["PLN", "z\u0142"],
  SEK: ["SEK"],
  SGD: ["SGD", "S$"],
  TRY: ["TRY", "TL", "\u20ba"],
  USD: ["USD", "US$"],
  ZAR: ["ZAR"],
};

export function snippetStatesCurrency(snippet: string, currency: string): boolean {
  const tokens = CURRENCY_TOKENS[currency.toUpperCase()];
  if (!tokens) return false;
  return tokens.some((token) =>
    /^[A-Za-z]+$/.test(token)
      ? new RegExp(`\\b${token}\\b`, "i").test(snippet)
      : snippet.includes(token),
  );
}

/** The snippet must contain the stated words, ignoring case and wrapping. */
export function snippetStatesText(snippet: string, valueText: string): boolean {
  const stated = normalizeWhitespace(valueText).toLowerCase();
  if (stated.length === 0) return false;
  return normalizeWhitespace(snippet).toLowerCase().includes(stated);
}

/** Accept every common thousands style: `1712`, `1,712`, `1 712`, `1'712`, `1.712`. */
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
  return [...forms].some((form) =>
    new RegExp(`(^|[^0-9])${form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^0-9]|$)`).test(snippet),
  );
}
