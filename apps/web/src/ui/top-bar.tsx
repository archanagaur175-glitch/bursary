import Link from "next/link";

import { PaletteTrigger } from "../filter/palette-trigger";

import { ThemeToggle } from "./theme-toggle";

export function TopBar() {
  return (
    <header className="sticky top-0 z-(--layer-header) border-b border-line bg-paper/95 backdrop-blur-sm">
      {/*
        Five controls plus the wordmark no longer fit one 390px row, and a
        header that overflows widens the layout viewport and drags the whole
        document sideways. Wrapping onto a second row keeps every destination
        reachable and the page inside the screen.
      */}
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2 sm:h-16 sm:flex-nowrap sm:px-6 sm:py-0">
        <Link
          href="/"
          className="font-display text-xl font-medium tracking-tight text-ink no-underline"
        >
          Bursary
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
          <Link
            href="/matches"
            className="rounded-sm px-2 py-1 text-sm text-ink-muted no-underline hover:text-ink"
          >
            Matches
          </Link>
          <Link
            href="/tracker"
            className="rounded-sm px-2 py-1 text-sm text-ink-muted no-underline hover:text-ink"
          >
            Tracker
          </Link>
          <Link
            href="/sign-in"
            className="rounded-sm px-2 py-1 text-sm text-ink-muted no-underline hover:text-ink"
          >
            Account
          </Link>
          <PaletteTrigger />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
