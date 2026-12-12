/**
 * The count ticker's arithmetic, separate from the component so the animation
 * can be tested without a clock or a DOM. It eases out cubic, which moves fast
 * at first and settles on the exact final count.
 */
export const TICKER_DURATION_MS = 450;

export function easeValue(
  from: number,
  to: number,
  elapsed: number,
  duration: number = TICKER_DURATION_MS,
): number {
  if (duration <= 0 || elapsed >= duration) return to;
  if (elapsed <= 0) return from;
  const progress = elapsed / duration;
  const eased = 1 - Math.pow(1 - progress, 3);
  return Math.round(from + (to - from) * eased);
}
