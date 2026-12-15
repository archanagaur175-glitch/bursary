/**
 * Registry → `sources` rows.
 *
 * The committed YAML registry is the source of truth for the crawl; the table
 * mirrors it so documents, verification events and scholarships can point at a
 * stable source id.
 */
import { sources } from "@bursary/db";
import type { SourceDefinition } from "@bursary/schema";

import type { PipelineDatabase } from "./types.js";

export interface RegisteredSource {
  id: string;
  definition: SourceDefinition;
}

export function sourceRowValues(source: SourceDefinition, now: Date) {
  return {
    slug: source.slug,
    name: source.name,
    kind: source.kind,
    tier: source.tier,
    country: source.country,
    base_url: source.base_url,
    robots_url: source.robots_url,
    tos_url: source.tos_url,
    enabled: source.enabled,
    approval_status: source.approval_status,
    approved_at: source.approved_at === null ? null : new Date(source.approved_at),
    approved_by: source.approved_by,
    robots_findings: source.robots_findings,
    tos_findings: source.tos_findings,
    rate_limit_ms: source.rate_limit_ms,
    user_agent: source.user_agent,
    discovery: source.discovery,
    notes: source.notes,
    updated_at: now,
  };
}

export async function upsertRegistry(
  db: PipelineDatabase,
  registry: readonly SourceDefinition[],
  now: Date,
): Promise<Map<string, RegisteredSource>> {
  const registered = new Map<string, RegisteredSource>();

  for (const source of registry) {
    const values = sourceRowValues(source, now);
    const [row] = await db
      .insert(sources)
      .values(values)
      .onConflictDoUpdate({ target: sources.slug, set: values })
      .returning({ id: sources.id });

    if (!row) throw new Error(`Source upsert returned no row for ${source.slug}`);
    registered.set(source.slug, { id: row.id, definition: source });
  }

  return registered;
}
