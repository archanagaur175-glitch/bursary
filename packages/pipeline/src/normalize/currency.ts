/**
 * Currency normaliser.
 *
 * Pages name money in many ways: `EUR 1,200`, `€1,200`, `1,200 euros`. The
 * normaliser maps the first recognised token to an ISO 4217 code and returns
 * null for anything ambiguous. Bare `$` is taken as USD and bare `¥` as JPY;
 * both choices are documented so a caller can prefer the page's own wording.
 */
const ISO_CODES = [
  "AED", "AUD", "BRL", "CAD", "CHF", "CLP", "CNY", "CZK", "DKK", "EGP", "EUR", "GBP",
  "HKD", "HUF", "IDR", "ILS", "INR", "JPY", "KES", "KRW", "MXN", "MYR", "NGN", "NOK",
  "NZD", "PHP", "PKR", "PLN", "RON", "RUB", "SAR", "SEK", "SGD", "THB", "TRY", "TWD",
  "UAH", "USD", "VND", "ZAR",
] as const;

interface Rule {
  pattern: RegExp;
  code: string;
}

const RULES: Rule[] = [
  { pattern: /\bPOUNDS?\s+STERLING\b/i, code: "GBP" },
  { pattern: /\b(US|UNITED STATES)\s+DOLLARS?\b/i, code: "USD" },
  { pattern: /\bCANADIAN\s+DOLLARS?\b/i, code: "CAD" },
  { pattern: /\bAUSTRALIAN\s+DOLLARS?\b/i, code: "AUD" },
  { pattern: /\bNEW ZEALAND\s+DOLLARS?\b/i, code: "NZD" },
  { pattern: /\bSINGAPORE\s+DOLLARS?\b/i, code: "SGD" },
  { pattern: /\bHONG KONG\s+DOLLARS?\b/i, code: "HKD" },
  { pattern: /\bSWISS\s+FRANCS?\b/i, code: "CHF" },
  { pattern: /\bEUROS?\b/i, code: "EUR" },
  { pattern: /\bPOUNDS?\b/i, code: "GBP" },
  { pattern: /\bYEN\b/i, code: "JPY" },
  { pattern: /\bWON\b/i, code: "KRW" },
  { pattern: /\bRUPEES?\b/i, code: "INR" },
  { pattern: /\bZLOTY\b/i, code: "PLN" },
  { pattern: /\bKORUNA\b/i, code: "CZK" },
  { pattern: /\bFORINT\b/i, code: "HUF" },
  { pattern: /\bLIRA\b/i, code: "TRY" },
  { pattern: /\bRAND\b/i, code: "ZAR" },
  { pattern: /\bDOLLARS?\b/i, code: "USD" },
  { pattern: /\bUS\$/, code: "USD" },
  { pattern: /\bR\$/, code: "BRL" },
  { pattern: /\bS\$/, code: "SGD" },
  { pattern: /\bHK\$/, code: "HKD" },
  { pattern: /\bNZ\$/, code: "NZD" },
  { pattern: /\bA\$/, code: "AUD" },
  { pattern: /\bC\$/, code: "CAD" },
  { pattern: /€/, code: "EUR" },
  { pattern: /£/, code: "GBP" },
  { pattern: /₹/, code: "INR" },
  { pattern: /₩/, code: "KRW" },
  { pattern: /₺/, code: "TRY" },
  { pattern: /₽/, code: "RUB" },
  { pattern: /₪/, code: "ILS" },
  { pattern: /zł/i, code: "PLN" },
  { pattern: /Kč/i, code: "CZK" },
  { pattern: /¥/, code: "JPY" },
  { pattern: /\$/, code: "USD" },
];

export function normalizeCurrency(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = raw.trim();
  if (text.length === 0) return null;

  for (const code of ISO_CODES) {
    const beforeAmount = new RegExp(`\\b${code}\\b\\s*[0-9]`, "i");
    const afterAmount = new RegExp(`[0-9]\\s*\\b${code}\\b`, "i");
    const alone = new RegExp(`^\\s*${code}\\s*$`, "i");
    if (beforeAmount.test(text) || afterAmount.test(text) || alone.test(text)) return code;
  }

  for (const rule of RULES) {
    if (rule.pattern.test(text)) return rule.code;
  }

  return null;
}
