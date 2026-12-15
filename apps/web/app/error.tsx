"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { Button } from "@/src/ui/button";

/**
 * The route-level error boundary. It renders inside the root layout, so the
 * shell stays put and the reader keeps a way home.
 *
 * Only the error's name and Next's digest are logged: a driver message can
 * carry the connection string, and this component runs in the browser where a
 * reader would see anything it printed. The heading receives focus so screen
 * readers announce the new surface.
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    console.error("route error:", error.name, error.digest ?? "no-digest");
    heading.current?.focus();
  }, [error]);

  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="text-sm tracking-wide text-ink-muted uppercase">Something went wrong</p>
      <h1 ref={heading} tabIndex={-1} className="mt-2 text-4xl sm:text-5xl">
        This page could not be loaded.
      </h1>
      <p className="mt-4 text-lg text-ink-muted">
        Nothing was saved or changed. Try again, or return to the catalogue and pick up where you
        left off.
      </p>
      {error.digest ? (
        <p className="mt-2 text-xs text-ink-muted">
          Reference <code>{error.digest}</code>
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Link href="/" className="text-sm font-medium text-accent">
          Back to the catalogue
        </Link>
      </div>
    </main>
  );
}
