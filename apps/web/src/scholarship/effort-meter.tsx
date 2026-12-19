import { effortPips } from "./meters";

/** Five pips with the level named beside them; the pips are decorative. */
export function EffortMeter({ effort }: { readonly effort: string | null }) {
  const pips = effortPips(effort);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">
          Effort
        </span>
        <span className="text-sm text-ink">{pips.label}</span>
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-1">
        {Array.from({ length: pips.total }, (_, index) => (
          <span
            key={index}
            className={
              index < pips.filled
                ? "h-2 flex-1 rounded-full bg-accent"
                : "h-2 flex-1 rounded-full bg-surface-sunken"
            }
          />
        ))}
      </div>
    </div>
  );
}
