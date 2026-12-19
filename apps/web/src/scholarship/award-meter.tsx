import { awardSpan } from "./meters";

/**
 * A logarithmic bar under the exact amount. The bar is decorative; the label
 * carries the value, so a screen reader never has to interpret a width.
 */
export function AwardMeter({
  min,
  max,
  currency,
  valueText = null,
}: {
  readonly min: number | null;
  readonly max: number | null;
  readonly currency: string | null;
  readonly valueText?: string | null;
}) {
  const span = awardSpan(min, max, currency);
  const label = span ? span.label : (valueText ?? "Amount unknown");

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
          Award
        </span>
        <span className="text-sm text-ink">{label}</span>
      </div>
      <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-sunken">
        {span && (
          <div
            className="h-full rounded-full bg-accent"
            style={{
              marginLeft: `${span.start * 100}%`,
              width: `${span.width * 100}%`,
            }}
          />
        )}
      </div>
    </div>
  );
}
