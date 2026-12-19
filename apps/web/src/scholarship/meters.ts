/**
 * The two meters a result card shows, as pure arithmetic.
 *
 * Awards span several orders of magnitude, so the bar is logarithmic: a linear
 * track would make every award below the largest look like zero. The bar only
 * visualises a value the card also states in words; it never invents a range
 * for a record whose amount is unknown.
 */
import { EFFORT_LEVELS, type EffortLevel } from "@bursary/schema";

import { EFFORT_LABELS, formatAmountRange } from "../search/labels";

/** The top of the track is EUR/USD 100,000; larger awards fill it. */
export const AWARD_METER_CEILING = 100_000;

/** A segment never becomes invisible for a tiny or exact amount. */
export const AWARD_METER_MIN_SPAN = 0.02;

/** Where an amount sits on the log track, clamped to 0…1. */
export function awardFraction(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const fraction = Math.log10(1 + amount) / Math.log10(1 + AWARD_METER_CEILING);
  return Math.min(1, Math.max(0, fraction));
}

export interface AwardSpan {
  /** Segment start on the track, 0…1. */
  readonly start: number;
  /** Segment width, at least `AWARD_METER_MIN_SPAN`. */
  readonly width: number;
  readonly label: string;
}

/**
 * The bar for a range. A known minimum and maximum fill the interval between
 * them; a one-sided value becomes a small marker at the known end.
 */
export function awardSpan(
  min: number | null,
  max: number | null,
  currency: string | null,
): AwardSpan | null {
  if (min === null && max === null) return null;

  const label = formatAmountRange(min, max, currency);
  if (label.length === 0) return null;

  if (min !== null && max !== null) {
    const start = awardFraction(min);
    return {
      start,
      width: Math.max(awardFraction(max) - start, AWARD_METER_MIN_SPAN),
      label,
    };
  }

  if (max !== null) {
    return { start: 0, width: Math.max(awardFraction(max), AWARD_METER_MIN_SPAN), label };
  }

  const start = awardFraction(min as number);
  return { start, width: AWARD_METER_MIN_SPAN, label };
}

export interface EffortPips {
  readonly filled: number;
  readonly total: number;
  readonly label: string;
}

/** Five pips, filled to the level's position; an unknown level fills none. */
export function effortPips(effort: string | null): EffortPips {
  const total = EFFORT_LEVELS.length;
  if (effort === null) return { filled: 0, total, label: "Unknown" };
  const index = (EFFORT_LEVELS as readonly string[]).indexOf(effort);
  if (index === -1) return { filled: 0, total, label: "Unknown" };
  return { filled: index + 1, total, label: EFFORT_LABELS[effort as EffortLevel] };
}
