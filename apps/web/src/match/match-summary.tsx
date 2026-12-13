import { Badge, type BadgeTone } from "../ui/badge";

import type { MatchReason, MatchResult } from "./evaluate";

/**
 * The fit badge, its tone and the "why" panel.
 *
 * The panel is a native `<details>`, so it opens without JavaScript and its
 * summary is reachable by keyboard. Reasons are grouped by state rather than
 * sorted by weight, because an applicant reads "what fits" before "what is
 * missing", and every unknown is listed as unknown rather than hidden.
 */
export function fitTone(score: number | null): BadgeTone {
  if (score === null) return "neutral";
  if (score >= 75) return "success";
  if (score >= 50) return "accent";
  return "neutral";
}

const STATE_TEXT: Record<MatchReason["state"], { readonly label: string; readonly tone: string }> =
  {
    match: { label: "Matches", tone: "text-success" },
    mismatch: { label: "Falls short", tone: "text-warn" },
    unknown: { label: "Not stated", tone: "text-ink-muted" },
  };

function ReasonList({
  title,
  reasons,
}: {
  readonly title: string;
  readonly reasons: readonly MatchReason[];
}) {
  if (reasons.length === 0) return null;

  return (
    <div>
      <p className="text-xs font-medium tracking-wide text-ink-muted uppercase">{title}</p>
      <ul className="mt-1 space-y-1">
        {reasons.map((reason) => {
          const state = STATE_TEXT[reason.state];
          return (
            <li key={reason.id} className="text-sm text-ink-muted">
              <span className="font-medium text-ink">{reason.label}:</span> {reason.detail}{" "}
              <span className={state.tone}>({state.label.toLowerCase()})</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MatchSummary({ result }: { readonly result: MatchResult }) {
  const matches = result.reasons.filter((reason) => reason.state === "match");
  const gaps = result.reasons.filter((reason) => reason.state === "mismatch");
  const unknowns = result.reasons.filter((reason) => reason.state === "unknown");

  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={fitTone(result.score)}>
          {result.score === null ? "Fit not scored" : `Fit ${result.score}/100`}
        </Badge>
        <span className="text-xs text-ink-muted">
          {result.score === null
            ? "Not enough answers to score this award."
            : `Scored on the ${result.possible} points this award states.`}
        </span>
      </div>

      <details className="mt-2">
        <summary className="cursor-pointer text-sm font-medium text-accent">
          Why this matches
        </summary>
        <div className="mt-3 space-y-3">
          <ReasonList title="What fits" reasons={matches} />
          <ReasonList title="Where it falls short" reasons={gaps} />
          <ReasonList title="Not enough information" reasons={unknowns} />
        </div>
      </details>
    </div>
  );
}
