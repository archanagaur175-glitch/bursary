import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getSession } from "@/src/auth/session";
import { serverDatabase } from "@/src/db/server";
import { isMatchProfileBlank } from "@/src/match/evaluate";
import { loadMatchCandidates, type MatchCandidate } from "@/src/match/query";
import { rankMatches } from "@/src/match/rank";
import { loadProfile } from "@/src/profile/query";
import { ScholarshipCard } from "@/src/scholarship/scholarship-card";

export const metadata: Metadata = {
  title: "Your matches",
  description: "Verified scholarships ranked against the answers in your profile.",
  robots: { index: false, follow: false },
};

const LIST_LIMIT = 50;
const linkClass = "text-accent";

function Notice({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="mt-8 rounded-md border border-line bg-surface p-6 text-ink">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 text-sm text-ink-muted">{children}</div>
    </section>
  );
}

function ProfileUnavailable() {
  return (
    <Notice title="Your answers are not available right now.">
      <p>
        We could not reach the profile store, so nothing was scored.{" "}
        <Link href="/matches" className={linkClass}>
          Try again
        </Link>{" "}
        or{" "}
        <Link href="/" className={linkClass}>
          browse the catalogue
        </Link>
        .
      </p>
    </Notice>
  );
}

function CatalogueUnavailable() {
  return (
    <Notice title="Matches are unavailable">
      <p>
        The scholarship database cannot be reached right now. Nothing was guessed;{" "}
        <Link href="/matches" className={linkClass}>
          try again
        </Link>{" "}
        once the connection is restored.
      </p>
    </Notice>
  );
}

function ProfileNeeded() {
  return (
    <Notice title="Finish your profile to see matches">
      <p>
        Matching reads the answers you gave and compares them with what each provider states. One
        answer is enough to start, and an empty answer is never counted against you.
      </p>
      <Link href="/onboarding" className={`${linkClass} mt-3 inline-block font-medium`}>
        Answer the 60-second form
      </Link>
    </Notice>
  );
}

function NoMatches({ ruledOut }: { readonly ruledOut: number }) {
  if (ruledOut > 0) {
    return (
      <Notice title="No verified award fits these answers yet">
        <p>
          Every award the catalogue holds states a requirement your answers do not meet — a study
          level, a citizenship, a residency or a minimum grade. Nothing was relaxed to fill the
          list.
        </p>
        <Link href="/onboarding" className={`${linkClass} mt-3 inline-block font-medium`}>
          Review your answers
        </Link>
      </Notice>
    );
  }

  return (
    <Notice title="The catalogue is empty">
      <p>
        New awards arrive through the sourcing pipeline, and only records whose provider page was
        verified are listed. Nothing is shown that has not been checked.
      </p>
    </Notice>
  );
}

export default async function MatchesPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const db = serverDatabase();

  // Scoring needs the profile, but the profile and the candidates are
  // independent reads: start both together so an active match page waits for
  // one catalogue latency instead of two.
  const [profileResult, candidatesResult] = await Promise.allSettled([
    loadProfile(db, session.user.id),
    loadMatchCandidates(db),
  ]);

  if (profileResult.status === "rejected") {
    // Name only: a driver message can carry the connection string.
    console.error(
      "profile load failed:",
      profileResult.reason instanceof Error ? profileResult.reason.name : "unknown",
    );
    return (
      <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-4xl sm:text-5xl">Your matches</h1>
        <ProfileUnavailable />
      </main>
    );
  }

  const profile = profileResult.value;
  if (!profile || isMatchProfileBlank(profile)) {
    return (
      <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-4xl sm:text-5xl">Your matches</h1>
        <ProfileNeeded />
      </main>
    );
  }

  if (candidatesResult.status === "rejected") {
    console.error(
      "match query failed:",
      candidatesResult.reason instanceof Error ? candidatesResult.reason.name : "unknown",
    );
    return (
      <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-4xl sm:text-5xl">Your matches</h1>
        <CatalogueUnavailable />
      </main>
    );
  }

  const candidates: MatchCandidate[] = candidatesResult.value;

  const ranking = rankMatches(profile, candidates);
  const shown = ranking.matches.slice(0, LIST_LIMIT);
  const today = new Date().toISOString().slice(0, 10);
  const fitCount = ranking.matches.length;
  const ruledOut = ranking.ruledOut.length;

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-sm tracking-wide text-ink-muted uppercase">Your matches</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Awards that fit your answers.</h1>
        <p className="mt-4 text-lg text-ink-muted">
          Ranked by how much of your profile each award agrees with. A stated requirement can rule
          an award out; a preference only moves it down. A question you left blank is never counted
          against you.
        </p>
        <p className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link href="/onboarding" className={linkClass}>
            Edit your answers
          </Link>
          <Link href="/" className={linkClass}>
            Browse every award
          </Link>
        </p>
      </header>

      <section aria-label="Matches" className="mt-8">
        <p className="text-sm text-ink-muted">
          {fitCount === 1 ? "1 award fits" : `${fitCount} awards fit`} the answers you gave.
          {ruledOut > 0
            ? ` ${ruledOut} ${ruledOut === 1 ? "award is" : "awards are"} ruled out by a stated requirement.`
            : ""}
        </p>

        {shown.length === 0 ? (
          <NoMatches ruledOut={ruledOut} />
        ) : (
          <ul className="mt-4 space-y-3">
            {shown.map((entry) => (
              <li key={entry.row.slug} className="result-row">
                <ScholarshipCard row={entry.row} today={today} match={entry.result} />
              </li>
            ))}
          </ul>
        )}

        {fitCount > shown.length ? (
          <p className="mt-4 text-sm text-ink-muted">
            Showing the best {shown.length} of {fitCount} matches. Narrow the catalogue on{" "}
            <Link href="/" className={linkClass}>
              the search page
            </Link>{" "}
            to see the rest.
          </p>
        ) : null}
      </section>
    </main>
  );
}
