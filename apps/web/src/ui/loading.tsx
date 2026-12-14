import type { ReactNode } from "react";

import { cx } from "./cx";

const WIDTHS = {
  narrow: "max-w-md",
  reading: "max-w-3xl",
  wide: "max-w-6xl",
} as const;

export type LoadingWidth = keyof typeof WIDTHS;

/**
 * A route-level loading shell. The label is the only thing a screen reader
 * hears; the blocks below it are decoration and are hidden from assistive
 * technology. Nothing here animates: a pulsing skeleton is motion the reader
 * may not want, and the reduced-motion audit rejects it on purpose.
 *
 * The fallback deliberately carries a heading and a `main` landmark but no
 * `id="main"`: while the real page streams in, both documents can briefly be
 * in the DOM, and a duplicate id would break the skip link. The heading keeps
 * the page valid for an assistive technology that arrives during that window.
 */
export function LoadingPage({
  label,
  width = "wide",
  children,
}: {
  readonly label: string;
  readonly width?: LoadingWidth;
  readonly children: ReactNode;
}) {
  return (
    <main className={cx("mx-auto px-4 py-10 sm:px-6 sm:py-14", WIDTHS[width])}>
      <h1 className="sr-only">{label}</h1>
      <p role="status" className="sr-only">
        {label}
      </p>
      <div aria-hidden="true">{children}</div>
    </main>
  );
}

/** A solid placeholder on the sunken surface, with no animation. */
export function SkeletonBlock({ className }: { readonly className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cx("rounded-md bg-surface-sunken", className)}
    />
  );
}

/** A result or record card while its real contents are still loading. */
export function SkeletonCard({ lines = 2 }: { readonly lines?: number }) {
  return (
    <div aria-hidden="true" className="rounded-md border border-line bg-surface p-5">
      <SkeletonBlock className="h-5 w-2/3" />
      <SkeletonBlock className="mt-3 h-4 w-1/3" />
      {Array.from({ length: lines }, (_, index) => (
        <SkeletonBlock key={index} className="mt-3 h-4 w-full" />
      ))}
    </div>
  );
}
