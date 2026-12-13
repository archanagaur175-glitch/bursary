import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getSession } from "@/src/auth/session";
import { serverDatabase } from "@/src/db/server";
import { SavedFilterList, type SavedFilterItem } from "@/src/filters/list";
import { latestDigests, loadSavedFilters } from "@/src/filters/query";
import { selectMailer } from "@/src/mail/mailer";

export const metadata: Metadata = {
  title: "Saved filters and alerts",
  description: "Keep a filter and choose whether new awards should reach your inbox.",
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

export default async function FiltersPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  let items: SavedFilterItem[];
  try {
    const db = serverDatabase();
    const filters = await loadSavedFilters(db, session.user.id);
    const digests = await latestDigests(
      db,
      session.user.id,
      filters.map((filter) => filter.id),
    );
    items = filters.map((filter) => ({
      filter,
      lastDigest: digests.get(filter.id) ?? null,
    }));
  } catch (error) {
    console.error("saved filter load failed:", error instanceof Error ? error.name : "unknown");
    return (
      <main id="main" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-4xl sm:text-5xl">Saved filters</h1>
        <Notice title="Your saved filters are unavailable right now">
          <p>
            We could not reach the filter store, so nothing is shown and nothing was changed.{" "}
            <Link href="/filters" className={linkClass}>
              Try again
            </Link>{" "}
            once the connection is back.
          </p>
        </Notice>
      </main>
    );
  }

  const consoleOnly = selectMailer().kind === "console";

  return (
    <main id="main" className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <header className="max-w-2xl">
        <p className="text-sm tracking-wide text-ink-muted uppercase">Your account</p>
        <h1 className="mt-2 text-4xl sm:text-5xl">Filters worth keeping.</h1>
        <p className="mt-4 text-lg text-ink-muted">
          A saved filter is the link you were looking at, stored with your account. Turn alerts on
          and a digest covers only awards added to the catalogue after the last one — never a
          deadline that moved.
        </p>
        <p className="mt-4 flex flex-wrap gap-4 text-sm">
          <Link href="/" className={linkClass}>
            Browse the catalogue
          </Link>
          <Link href="/matches" className={linkClass}>
            See awards that fit your answers
          </Link>
          <Link href="/tracker" className={linkClass}>
            Your tracker
          </Link>
        </p>
      </header>

      {consoleOnly ? (
        <p className="mt-6 rounded-md border border-line bg-surface-sunken p-4 text-sm text-ink">
          Mail delivery is not configured in this environment. A digest is still recorded and
          written to the server log with a redacted recipient; set <code>RESEND_API_KEY</code> and{" "}
          <code>MAIL_FROM</code> to send real email.
        </p>
      ) : null}

      {items.length === 0 ? (
        <Notice title="No saved filters yet">
          <p>
            Build a filter on the catalogue, then choose <strong>Save filter</strong> in the rail.
            The saved filter keeps every choice, and the link alone still works without an account.
          </p>
          <p className="mt-3">
            <Link href="/" className={`${linkClass} font-medium`}>
              Choose a filter
            </Link>
          </p>
        </Notice>
      ) : (
        <SavedFilterList items={items} />
      )}
    </main>
  );
}
