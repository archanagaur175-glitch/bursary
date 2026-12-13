"use client";

/**
 * Saved filters and their alert controls.
 *
 * A saved filter is a row, not a copy of the catalogue: alerts are turned on
 * here, a digest can be sent through the same path the scheduled job will use,
 * and the row can be removed. Every write is a server action that re-reads the
 * session, so the message shown is the server's answer and never an optimistic
 * claim. "Send now" names the console transport when no mail is configured.
 */
import { useState } from "react";

import Link from "next/link";

import type { DigestSummary, SavedFilter } from "@bursary/schema";

import { removeFilterAction, sendDigestAction, setFilterAlertsAction } from "../filters/actions";
import { formatDate } from "../search/labels";
import { activeFilterCount, activeFilters } from "../search/active";
import { serializeFilter } from "../search/url";
import { Button } from "../ui/button";

export interface SavedFilterItem {
  readonly filter: SavedFilter;
  readonly lastDigest: DigestSummary | null;
}

function filterHref(filter: SavedFilter): string | null {
  if (!filter.query) return null;
  const query = serializeFilter(filter.query);
  return query ? `/?${query}` : "/";
}

function describe(filter: SavedFilter): string {
  if (!filter.query) {
    return "This filter can no longer be read, so it has no link. Delete it and save the filter again.";
  }

  const labels = activeFilters(filter.query).map((entry) => entry.label);
  if (labels.length === 0) return "No filters set — this saves the whole catalogue.";
  const shown = labels.slice(0, 4).join(" · ");
  return labels.length > 4 ? `${shown} · +${labels.length - 4} more` : shown;
}

function digestLine(summary: DigestSummary | null): string {
  if (!summary) return "No digest has been sent for this filter.";
  const when = formatDate(summary.periodEnd);
  if (summary.total === null) return `Last digest covered up to ${when}; its record is unreadable.`;
  const count =
    summary.total === 0
      ? "no new matches"
      : `${summary.total} ${summary.total === 1 ? "match" : "matches"}`;
  return `Last digest covered up to ${when}: ${count}.`;
}

function SavedFilterRow({ item }: { readonly item: SavedFilterItem }) {
  const { filter, lastDigest } = item;
  const [busy, setBusy] = useState<"alerts" | "send" | "delete" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const href = filterHref(filter);
  const count = filter.query ? activeFilterCount(filter.query) : 0;

  async function run(
    kind: "alerts" | "send" | "delete",
    work: () => Promise<{
      readonly ok: boolean;
      readonly message: string;
    }>,
  ) {
    setBusy(kind);
    setError(null);
    try {
      const result = await work();
      if (result.ok) setMessage(result.message);
      else setError(result.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <li className="rounded-md border border-line bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">{filter.name}</h2>
        <p className="text-sm text-ink-muted">
          {filter.alertsEnabled ? "Alerts on" : "Alerts off"}
          {count > 0 ? ` · ${count} ${count === 1 ? "filter" : "filters"}` : ""}
        </p>
      </div>

      <p className="mt-2 text-sm text-ink-muted">{describe(filter)}</p>
      <p className="mt-1 text-xs text-ink-muted">{digestLine(lastDigest)}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {href ? (
          <Link
            href={href}
            className="inline-flex h-8 items-center justify-center rounded-sm border border-line-strong bg-surface px-3 text-sm font-medium text-ink no-underline hover:bg-surface-sunken"
          >
            Open this filter
          </Link>
        ) : null}
        <Button
          variant={filter.alertsEnabled ? "secondary" : undefined}
          size="sm"
          aria-pressed={filter.alertsEnabled}
          disabled={busy !== null}
          onClick={() =>
            run("alerts", () =>
              setFilterAlertsAction({ id: filter.id, alertsEnabled: !filter.alertsEnabled }),
            )
          }
        >
          {filter.alertsEnabled ? "Turn alerts off" : "Turn alerts on"}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={busy !== null || !filter.alertsEnabled}
          onClick={() => run("send", () => sendDigestAction({ id: filter.id }))}
        >
          {busy === "send" ? "Sending…" : "Send now"}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy !== null}
          onClick={() => {
            if (!window.confirm(`Delete the saved filter "${filter.name}"?`)) return;
            void run("delete", () => removeFilterAction({ id: filter.id }));
          }}
        >
          {busy === "delete" ? "Deleting…" : "Delete"}
        </Button>
      </div>

      {filter.alertsEnabled ? (
        <p className="mt-2 text-xs text-ink-muted">
          A digest covers awards added to the catalogue since the last one. The scheduled weekly job
          lands later in this phase; Send now uses the same mail path.
        </p>
      ) : null}

      <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
        {message ?? ""}
      </p>
      <p role="alert" className="min-h-5 text-sm text-danger">
        {error ?? ""}
      </p>
    </li>
  );
}

export function SavedFilterList({ items }: { readonly items: readonly SavedFilterItem[] }) {
  return (
    <ul className="mt-8 space-y-4">
      {items.map((item) => (
        <SavedFilterRow key={item.filter.id} item={item} />
      ))}
    </ul>
  );
}
