import type { ReactNode } from "react";

/**
 * The one panel the product uses to state a fact it cannot show: an outage, an
 * empty list or a refusal. It matches the catalogue's empty-state surface, so a
 * failure on one page never looks like a different product from a failure on
 * another.
 */
export function Notice({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section className="mt-8 rounded-md border border-line bg-surface p-6 text-ink">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 text-sm text-ink-muted">{children}</div>
    </section>
  );
}
