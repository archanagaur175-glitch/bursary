/**
 * The words and colours on the 1200×630 social card.
 *
 * The copy is pure so it can be tested without rendering an image, and the
 * palette repeats the light tokens because an `ImageResponse` renders outside
 * the document and cannot read CSS custom properties. Unknown values are said
 * plainly rather than replaced with a guess.
 */
import { countryName, formatAmountRange, formatDate } from "../search/labels";
import { deadlineUrgency } from "./deadline";
import type { ScholarshipDetail } from "./detail";

export const OG_SIZE = { width: 1200, height: 630 } as const;

/**
 * A card changes only when its record is re-verified, and the slug is its whole
 * address, so a CDN may hold it for a day and keep serving it while refreshing.
 * Browsers revalidate every time, which keeps a corrected card from lingering on
 * the device that asked for it next.
 */
export const OG_CACHE_CONTROL =
  "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800";

export const OG_COLORS = {
  paper: "#faf6ee",
  surface: "#ffffff",
  ink: "#1b1712",
  muted: "#574e42",
  line: "#ded4c3",
  accent: "#0b5f52",
} as const;

export interface OgCopy {
  readonly title: string;
  readonly provider: string;
  readonly award: string;
  readonly deadline: string;
}

const MAX_TITLE = 108;

/** Truncates on a word boundary so the card never cuts a word in half. */
export function truncateTitle(title: string, max = MAX_TITLE): string {
  if (title.length <= max) return title;
  const cut = title.slice(0, max);
  const space = cut.lastIndexOf(" ");
  const head = space > max * 0.6 ? cut.slice(0, space) : cut;
  return `${head.trimEnd()}…`;
}

export function ogCopy(detail: ScholarshipDetail, today: string): OgCopy {
  const award = formatAmountRange(detail.amountMin, detail.amountMax, detail.currency);
  const urgency = detail.nextDeadline !== null ? deadlineUrgency(detail.nextDeadline, today) : null;
  return {
    title: truncateTitle(detail.title),
    provider: [detail.providerName, countryName(detail.providerCountry)]
      .filter(Boolean)
      .join(" · "),
    award: award || detail.valueText || "Amount not stated",
    deadline:
      detail.nextDeadline === null
        ? "Deadline not stated"
        : (urgency?.label ?? formatDate(detail.nextDeadline)),
  };
}
