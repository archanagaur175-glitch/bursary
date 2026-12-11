/**
 * The schema.org record for one scholarship.
 *
 * schema.org has no `Scholarship` type; the honest fit is `MonetaryGrant` (a
 * funder, an amount and the things it funds). Nothing is added that the record
 * cannot prove: an amount appears only when minimum and maximum are the same
 * stated figure, and a country list appears only when the page named one. A
 * range is left to the visible page text rather than flattened into one number.
 */
import { countryName } from "../search/labels";
import type { ScholarshipDetail } from "./detail";

export type JsonLdRecord = Record<string, unknown>;

export function scholarshipJsonLd(
  detail: ScholarshipDetail,
  pageUrl: string,
): JsonLdRecord {
  const funder: JsonLdRecord = {
    "@type": "Organization",
    name: detail.providerName,
  };
  if (detail.providerUrl) funder.url = detail.providerUrl;

  const record: JsonLdRecord = {
    "@context": "https://schema.org",
    "@type": "MonetaryGrant",
    name: detail.title,
    description: detail.summary,
    url: pageUrl,
    sameAs: detail.sourceUrl,
    funder,
  };

  if (
    detail.amountMin !== null &&
    detail.amountMax !== null &&
    detail.amountMin === detail.amountMax &&
    detail.currency
  ) {
    record.amount = {
      "@type": "MonetaryAmount",
      value: detail.amountMin,
      currency: detail.currency,
    };
  }

  if (detail.studyCountries.length > 0) {
    record.eligibleRegion = detail.studyCountries.map((code) => ({
      "@type": "Country",
      name: countryName(code),
    }));
  }

  if (detail.lastVerifiedAt) record.dateModified = detail.lastVerifiedAt;

  return record;
}

/**
 * Serialises the record for an inline `<script>`.
 *
 * Escaping `<`, `>` and `&` as JSON unicode escapes keeps the payload valid
 * JSON while making a `</script>` inside a title unable to close the element.
 */
export function serializeJsonLd(record: JsonLdRecord): string {
  return JSON.stringify(record)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}
