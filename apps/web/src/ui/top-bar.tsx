import Link from "next/link";

import { PaletteTrigger } from "../filter/palette-trigger";

import { ThemeToggle } from "./theme-toggle";

export function TopBar() {
  return (
    <header className="sticky top-0 z-(--layer-header) border-b border-line bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="font-display text-xl font-medium tracking-tight text-ink no-underline"
        >
          Bursary
        </Link>
        <nav aria-label="Main" className="flex items-center gap-2">
          <Link
            href="/matches"
            className="rounded-sm px-2 py-1 text-sm text-ink-muted no-underline hover:text-ink"
          >
            Matches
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
