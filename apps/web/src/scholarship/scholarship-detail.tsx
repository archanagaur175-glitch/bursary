import type { EducationLevel } from "@bursary/schema";

import { ApplicationControl } from "../applications/application-control";
import type { ApplicationState } from "../applications/state";
import {
  AWARD_TYPE_LABELS,
  countryName,
  EFFORT_LABELS,
  formatAmountRange,
  formatDate,
  RECURRENCE_LABELS,
} from "../search/labels";
import { Badge } from "../ui/badge";
import { StatusBadge, VerificationBadge } from "./badges";
import { deadlineUrgency } from "./deadline";
import { EligibilityChecklist } from "./eligibility-checklist";
import { SourceTrust } from "./source-trust";
import { DETAIL_LABELS, type ScholarshipDetail as ScholarshipDetailData } from "./detail";

function Fact({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-[0.12em] text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink">{value}</dd>
    </div>
  );
}

function deadlineText(nextDeadline: string | null, today: string): string {
  if (nextDeadline === null) return "Unknown";
  const urgency = deadlineUrgency(nextDeadline, today);
  return urgency ? urgency.label : formatDate(nextDeadline);
}

function levelNames(levels: readonly EducationLevel[]): string {
  return levels.map((level) => DETAIL_LABELS.levels[level] ?? level).join(", ");
}

/**
 * One award, rendered by both the intercepted drawer and the full page.
 *
 * The facts come straight from the record; the eligibility checklist says what
 * the page states and what it never said; the source section names the page
 * and the quotes behind the record. The heading level follows the host: the
 * full page owns the document's `h1`, while the drawer sits under its own
 * heading and keeps the title and sections one level down.
 */
export function ScholarshipDetail({
  detail,
  today,
  application,
  headingLevel = "dialog",
}: {
  readonly detail: ScholarshipDetailData;
  readonly today: string;
  readonly application: ApplicationState;
  readonly headingLevel?: "page" | "dialog";
}) {
  const Title = headingLevel === "page" ? "h1" : "h2";
  const sectionLevel = headingLevel === "page" ? "page" : "dialog";
  const provider = [detail.providerName, countryName(detail.providerCountry)]
    .filter(Boolean)
    .join(" · ");
  const award =
    formatAmountRange(detail.amountMin, detail.amountMax, detail.currency) ||
    detail.valueText ||
    "Unknown";
  const effort =
    detail.effort === null ? "Unknown" : (EFFORT_LABELS[detail.effort] ?? detail.effort);
  const effortHours =
    detail.effortHoursEst !== null ? ` · about ${detail.effortHoursEst} hours` : "";

  return (
    <article aria-labelledby="detail-title">
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge status={detail.status} />
        <VerificationBadge lastVerifiedAt={detail.lastVerifiedAt} />
        <Badge tone="neutral">{AWARD_TYPE_LABELS[detail.awardType] ?? detail.awardType}</Badge>
      </div>

      <Title id="detail-title" className="mt-3 text-2xl font-semibold text-ink">
        {detail.title}
      </Title>
      <p className="mt-1 text-sm text-ink-muted">{provider}</p>
      <p className="mt-4 text-sm text-ink">{detail.summary}</p>

      <div className="mt-4">
        <ApplicationControl slug={detail.slug} state={application} />
      </div>

      <dl className="mt-5 grid gap-x-6 gap-y-3 border-y border-line py-4 sm:grid-cols-2">
        <Fact label="Award" value={award} />
        <Fact label="Effort" value={`${effort}${effortHours}`} />
        <Fact label="Deadline" value={deadlineText(detail.nextDeadline, today)} />
        <Fact label="Repeats" value={RECURRENCE_LABELS[detail.recurrence] ?? detail.recurrence} />
        <Fact
          label="Awards available"
          value={detail.awardsCount === null ? "Unknown" : String(detail.awardsCount)}
        />
        <Fact label="Study level" value={levelNames(detail.levels) || "Unknown"} />
      </dl>

      <div className="mt-6">
        <EligibilityChecklist detail={detail} headingLevel={sectionLevel} />
      </div>

      <div className="mt-6">
        <SourceTrust detail={detail} headingLevel={sectionLevel} />
      </div>
    </article>
  );
}

/** Shown when the detail query itself fails; a database outage is not a 404. */
export function DetailUnavailable({
  headingLevel = "dialog",
}: {
  headingLevel?: "page" | "dialog";
}) {
  const Heading = headingLevel === "page" ? "h1" : "h2";
  return (
    <section
      aria-label="Scholarship details"
      className="rounded-md border border-line bg-surface p-6 text-ink"
    >
      <Heading className="text-lg font-semibold">Details are unavailable</Heading>
      <p className="mt-2 text-sm text-ink-muted">
        The scholarship database cannot be reached right now. Nothing was guessed; try again once
        the connection is restored.
      </p>
    </section>
  );
}
