import { formatDate } from "../search/labels";
import type { ScholarshipDetail } from "./detail";

const linkClass = "break-words text-accent underline-offset-2 hover:underline";

/**
 * Where the record came from and how strongly it is backed. The provider page
 * is the source of record, the apply link is the provider's own, and the quote
 * count says how much of the record a reader can check.
 */
export function SourceTrust({
  detail,
  headingLevel = "dialog",
}: {
  readonly detail: ScholarshipDetail;
  readonly headingLevel?: "page" | "dialog";
}) {
  const verified = detail.lastVerifiedAt ? formatDate(detail.lastVerifiedAt) : null;
  const quotes = detail.evidence.length;
  const score = Math.round(detail.confidence * 100);
  const Heading = headingLevel === "page" ? "h2" : "h3";

  return (
    <section aria-labelledby="source-title">
      <Heading id="source-title" className="text-lg font-semibold text-ink">
        Source and trust
      </Heading>
      <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
        <dt className="text-ink-muted">Provider page</dt>
        <dd>
          <a href={detail.sourceUrl} rel="noreferrer" className={linkClass}>
            {detail.sourceUrl}
          </a>
        </dd>
        <dt className="text-ink-muted">Apply</dt>
        <dd>
          {detail.applyUrl ? (
            <a href={detail.applyUrl} rel="noreferrer" className={linkClass}>
              Apply on the provider site
            </a>
          ) : (
            "No separate application link recorded"
          )}
        </dd>
        <dt className="text-ink-muted">Last verified</dt>
        <dd>{verified ?? "Not yet verified"}</dd>
        <dt className="text-ink-muted">Evidence</dt>
        <dd>
          {quotes} verbatim {quotes === 1 ? "quote" : "quotes"} stored from the provider page
        </dd>
        <dt className="text-ink-muted">Verification score</dt>
        <dd>{score}%</dd>
      </dl>
      <p className="mt-3 text-sm text-ink-muted">
        Every non-null amount, deadline and eligibility value carries a quote from this page.
        Anything the page did not state stays unknown rather than being filled in.
      </p>
    </section>
  );
}
