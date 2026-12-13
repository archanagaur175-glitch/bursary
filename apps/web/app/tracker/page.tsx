import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import type { TrackerEntry } from "@bursary/schema";

import { loadTracker } from "@/src/applications/tracker-query";
import { getSession } from "@/src/auth/session";
import { serverDatabase } from "@/src/db/server";
import { Board } from "@/src/tracker/board";
import { TrackerList } from "@/src/tracker/list";
import { ReminderTools } from "@/src/tracker/reminder-tools";
import { parseView, viewHref, type TrackerView } from "@/src/tracker/view";

export const metadata: Metadata = {
  title: "Your tracker",
  description: "Every award you saved, from the first checklist step to the outcome.",
  robots: { index: false, follow: false },
};

const linkClass = "text-accent";

function Notice({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="mt-8 rounded-md border border-line bg-surface p-6 text-ink">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 text-sm text-ink-muted">{children}</div>
    </section>
  );
}

function ViewTabs({ current }: { readonly current: TrackerView }) {
  const tabs: Array<{ view: TrackerView; label: string }> = [
    { view: "board", label: "Board" },
    { view: "list", label: "List" },
  ];

  return (
    <nav aria-label="Tracker view" className="mt-4">
      <ul className="flex gap-2">
        {tabs.map((tab) => {
          const active = tab.view === current;
          return (
            <li key={tab.view}>
              <Link
                href={viewHref(tab.view)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex rounded-sm border px-3 py-1 text-sm no-underline ${
                  active
                    ? "border-line-strong bg-surface text-ink"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function EmptyTracker() {
  return (
    <Notice title="Nothing in your tracker yet">
      <p>
        Saving an award puts it in the Saved column, where you can add a checklist, notes and a
        reminder. Nothing is created until you choose it.
      </p>
      <p className="mt-3 flex flex-wrap gap-4">
        <Link href="/matches" className={`${linkClass} font-medium`}>
          See awards that fit your answers
        </Link>
        <Link href="/" className={linkClass}>
          Browse the catalogue
        </Link>
      </p>
    </Notice>
  );
}

export default async function TrackerPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const view = parseView((await searchParams).view);

  let entries: TrackerEntry[];
  try {
    entries = await loadTracker(serverDatabase(), session.user.id);
  } catch (error) {
    console.error("tracker load failed:", error instanceof Error ? error.name : "unknown");
    return (
      <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-4xl sm:text-5xl">Your tracker</h1>
        <Notice title="Your tracker is unavailable right now">
          <p>
            We could not reach the tracker store, so nothing is shown and nothing was changed.{" "}
            <Link href="/tracker" className={linkClass}>
              Try again
            </Link>{" "}
            once the connection is back.
          </p>
        </Notice>
      </main>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const count = entries.length;
  const now = Date.now();
  const due = entries.reduce(
    (total, entry) =>
      total +
      entry.reminders.filter(
        (reminder) => reminder.status === "scheduled" && Date.parse(reminder.sendAt) <= now,
      ).length,
    0,
  );

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-sm tracking-wide text-ink-muted uppercase">Your tracker</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Every application in one place.</h1>
        <p className="mt-4 text-lg text-ink-muted">
          {count === 0
            ? "Nothing is tracked yet."
            : count === 1
              ? "One award is tracked."
              : `${count} awards are tracked.`}{" "}
          A saved award keeps the deadline its provider stated when you saved it, so a later update
          to the catalogue cannot move a date you are working towards.
        </p>
        <p className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link href="/matches" className={linkClass}>
            Find more awards
          </Link>
          <Link href="/onboarding" className={linkClass}>
            Edit your answers
          </Link>
          <Link href="/filters" className={linkClass}>
            Saved filters and alerts
          </Link>
        </p>
      </header>

      <ViewTabs current={view} />

      {count > 0 ? <ReminderTools due={due} /> : null}

      {count === 0 ? (
        <EmptyTracker />
      ) : view === "list" ? (
        <TrackerList entries={entries} today={today} />
      ) : (
        <div className="mt-6">
          <Board entries={entries} today={today} />
        </div>
      )}

      {count > 0 ? (
        <p className="mt-6 text-xs text-ink-muted">
          Checklist steps, notes and reminder times are stored with the application. A reminder fires
          at 09:00 UTC on the day you chose, and Send due reminders delivers the ones whose time has
          come; the scheduled job lands with Phase 4. The calendar download carries every stated
          deadline, including the alarms you set here.
        </p>
      ) : null}
    </main>
  );
}
