import type { AwardType, EducationLevel } from "@bursary/schema";
import Link from "next/link";

import type { MatchResult } from "../match/evaluate";
import { MatchSummary } from "../match/match-summary";
import { AWARD_TYPE_LABELS, countryName, formatDate, LEVEL_LABELS } from "../search/labels";
import type { ScholarshipRow } from "../search/query";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { AwardMeter } from "./award-meter";
import { StatusBadge, VerificationBadge } from "./badges";
import { deadlineUrgency } from "./deadline";
import { EffortMeter } from "./effort-meter";

function levelNames(levels: readonly string[]): string {
  return levels.map((level) => LEVEL_LABELS[level as EducationLevel] ?? level).join(", ");
}

/**
 * One result as a card: the facts the catalogue verified, the two meters, the
 * deadline state and, when given, the applicant's fit for this award. The fit
 * panel is optional because the public catalogue has no profile to compare to.
 */
export function ScholarshipCard({
  row,
  today,
  match,
}: {
  readonly row: ScholarshipRow;
  readonly today: string;
  readonly match?: MatchResult;
}) {
  const titleId = `scholarship-${row.slug}-title`;
  const urgency = deadlineUrgency(row.nextDeadline, today);
  const provider = [row.providerName, countryName(row.providerCountry)].filter(Boolean).join(" · ");
  const levels = levelNames(row.levels);

  return (
    <Card>
      <article aria-labelledby={titleId}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-ink">
              <Link href={`/s/${row.slug}`} className="text-ink no-underline hover:underline">
                {row.title}
              </Link>
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              {provider}
              {levels ? ` · ${levels}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge status={row.status} />
            <VerificationBadge lastVerifiedAt={row.lastVerifiedAt} />
          </div>
        </div>

        {row.summary ? <p className="mt-3 text-sm text-ink">{row.summary}</p> : null}

        {match ? <MatchSummary result={match} /> : null}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <AwardMeter
            min={row.amountMin}
            max={row.amountMax}
            currency={row.currency}
            valueText={row.valueText}
          />
          <EffortMeter effort={row.effort} />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <Badge tone="neutral">
            {AWARD_TYPE_LABELS[row.awardType as AwardType] ?? row.awardType}
          </Badge>
          {urgency ? (
            <Badge tone={urgency.tone}>{urgency.label}</Badge>
          ) : (
            <Badge tone="neutral">Deadline unknown</Badge>
          )}
          <span className="ml-auto text-xs text-ink-muted">
            {row.lastVerifiedAt
              ? `Source checked ${formatDate(row.lastVerifiedAt)}`
              : "Source not yet verified"}
          </span>
        </div>
      </article>
    </Card>
  );
}
