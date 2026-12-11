import { Badge, type BadgeTone } from "../ui/badge";
import {
  eligibilityChecklist,
  quoteFor,
  type ChecklistState,
  type ScholarshipDetail,
} from "./detail";

const stateTone: Record<ChecklistState, BadgeTone> = {
  yes: "success",
  no: "danger",
  unknown: "neutral",
};

const stateLabel: Record<ChecklistState, string> = {
  yes: "Yes",
  no: "No",
  unknown: "Unknown",
};

/**
 * What the provider's page states, item by item. Three states only: the page
 * says yes, it explicitly excludes someone, or it never says. The evidence is
 * folded away under each row so a reader can check the quote without leaving
 * the drawer.
 */
export function EligibilityChecklist({
  detail,
  headingLevel = "dialog",
}: {
  readonly detail: ScholarshipDetail;
  readonly headingLevel?: "page" | "dialog";
}) {
  const Heading = headingLevel === "page" ? "h2" : "h3";
  return (
    <section aria-labelledby="eligibility-title">
      <Heading id="eligibility-title" className="text-lg font-semibold text-ink">
        Eligibility
      </Heading>
      <p className="mt-1 text-sm text-ink-muted">
        This is what the provider&rsquo;s page states, not a personal match against your profile.
        Anything the page did not say is shown as unknown.
      </p>

      <ul className="mt-3 divide-y divide-line border-y border-line">
        {eligibilityChecklist(detail).map((item) => {
          const quote = quoteFor(detail, item.evidenceFields);
          return (
            <li key={item.id} className="py-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="text-sm font-medium text-ink">{item.label}</span>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="break-words text-sm text-ink">{item.value}</span>
                  <Badge tone={stateTone[item.state]}>{stateLabel[item.state]}</Badge>
                </span>
              </div>
              {quote && (
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-xs text-accent">Quoted evidence</summary>
                  <blockquote className="mt-1 border-l-2 border-line-strong pl-3 text-xs text-ink-muted">
                    “{quote.snippet}”
                  </blockquote>
                </details>
              )}
            </li>
          );
        })}
      </ul>

      {detail.notes && (
        <p className="mt-3 text-sm text-ink-muted">
          <span className="font-medium text-ink">Provider notes:</span> {detail.notes}
        </p>
      )}
    </section>
  );
}
