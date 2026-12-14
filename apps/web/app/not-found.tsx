import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/**
 * The one 404 for the whole product, including a scholarship slug that does
 * not exist or was removed. It offers the two public ways forward and says
 * plainly that nothing was found rather than showing an empty page.
 */
export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="text-sm tracking-wide text-ink-muted uppercase">404</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">That page could not be found.</h1>
      <p className="mt-4 text-lg text-ink-muted">
        The address may have changed, or the award may no longer be in the verified catalogue.
        Nothing was guessed to fill the gap.
      </p>
      <p className="mt-6 flex flex-wrap gap-4 text-sm">
        <Link href="/" className="font-medium text-accent">
          Browse the catalogue
        </Link>
        <Link href="/matches" className="text-accent">
          See awards that fit your answers
        </Link>
      </p>
    </main>
  );
}
