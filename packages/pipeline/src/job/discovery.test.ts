import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import { eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import {
  createDatabase,
  requireDatabaseUrl,
  reviewQueue,
  scholarships,
  sourceDocuments,
  sources,
  verificationEvents,
} from "@bursary/db";
import { sourceDefinitionSchema, type ScholarshipExtraction } from "@bursary/schema";

import type { Extractor } from "../extract/types.js";
import { runPipelineJob } from "./run.js";
import type { PipelineDatabase } from "./types.js";

function openDatabase() {
  try {
    requireDatabaseUrl();
    return createDatabase();
  } catch {
    return null;
  }
}

async function hasSchema(): Promise<boolean> {
  if (!database) return false;
  try {
    const result = (await database.db.execute(
      sql`SELECT to_regclass('public.sources') AS sources, to_regclass('public.scholarships') AS scholarships`,
    )) as Array<{ sources: string | null; scholarships: string | null }>;
    return Boolean(result[0]?.sources && result[0]?.scholarships);
  } catch {
    return false;
  }
}

const database = openDatabase();
const ready = await hasSchema();
const suffix = randomUUID().slice(0, 8);
const sourceSlug = `discovery-test-${suffix}`;
const baseUrl = `https://example.org/discovery/${suffix}`;
const awardUrl = `${baseUrl}/award`;
let createdSourceId: string | null = null;

const userAgent = "BursaryBot/0.1 (+https://example.org; test)";

function fixture(name: string): string {
  return readFileSync(new URL(`../../fixtures/e2e/${name}`, import.meta.url), "utf8");
}

function definition() {
  return sourceDefinitionSchema.parse({
    slug: sourceSlug,
    name: "Discovery Test Source",
    kind: "catalogue",
    tier: "A",
    country: null,
    base_url: baseUrl,
    robots_url: null,
    tos_url: null,
    enabled: true,
    approval_status: "approved",
    approved_at: "2026-12-07T12:00:00Z",
    approved_by: "archanagaur175-glitch",
    robots_findings: "allowed",
    tos_findings: "allowed",
    rate_limit_ms: 1000,
    user_agent: userAgent,
    discovery: "catalogue",
    notes: null,
  });
}

afterAll(async () => {
  if (!database || !ready) return;

  const rows = await database.db
    .select({ id: sources.id })
    .from(sources)
    .where(eq(sources.slug, sourceSlug));
  const sourceId = rows[0]?.id ?? createdSourceId;

  if (sourceId) {
    await database.db.delete(scholarships).where(eq(scholarships.source_id, sourceId));
    await database.db.delete(reviewQueue).where(eq(reviewQueue.source_id, sourceId));
    await database.db.delete(verificationEvents).where(eq(verificationEvents.source_id, sourceId));
    await database.db.delete(sources).where(eq(sources.id, sourceId));
  }
  await database.close();
});

function fetchFor(): typeof fetch {
  const entry = `<html><body><main><h1>International funding</h1><a href="${awardUrl}">An award</a></main></body></html>`;
  const detail = fixture("global.html");

  return (async (input: Parameters<typeof fetch>[0]) => {
    const url = input instanceof URL ? input : new URL(String(input));
    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /", {
        status: 200,
        headers: { "content-type": "text/plain" },
      });
    }
    const html = url.pathname.endsWith("/award") ? detail : entry;
    return new Response(html, {
      status: 200,
      headers: { "content-type": "text/html", etag: `"${url.pathname}"` },
    });
  }) as typeof fetch;
}

function discoveryExtractor(item: ScholarshipExtraction): Extractor {
  return {
    name: "discovery-test",
    async extract(input) {
      return input.url === awardUrl ? [structuredClone(item)] : [];
    },
    discover(input) {
      return input.url === baseUrl ? [awardUrl] : [];
    },
  };
}

async function cleanup(db: PipelineDatabase, sourceId: string) {
  await db.delete(scholarships).where(eq(scholarships.source_id, sourceId));
  await db.delete(reviewQueue).where(eq(reviewQueue.source_id, sourceId));
  await db.delete(verificationEvents).where(eq(verificationEvents.source_id, sourceId));
  await db.delete(sources).where(eq(sources.id, sourceId));
}

describe.skipIf(!ready)("scheduled pipeline discovery", { timeout: 30_000 }, () => {
  it("crawls the pages an extractor discovers and persists their records", async () => {
    if (!database) return;
    const db = database.db;
    const fixed = new Date("2026-01-01T12:00:00.000Z");

    const candidates = JSON.parse(fixture("candidates.json")) as Array<{
      items: ScholarshipExtraction[];
    }>;
    const baseItem = candidates[0]!.items[0]!;
    const item: ScholarshipExtraction = {
      ...baseItem,
      title: `Zz Discovery Test Award ${suffix}`,
      source_url: awardUrl,
    };

    const result = await runPipelineJob({
      db,
      registry: [definition()],
      extractor: discoveryExtractor(item),
      now: () => fixed,
      fetchImpl: fetchFor(),
      sleep: async () => {},
    });

    expect(result.summary.crawled).toBe(2);
    expect(result.summary.sourcesSelected).toBe(1);
    expect(result.shard).toBeNull();
    expect(result.summary.parsed).toBe(2);
    expect(result.summary.candidates).toBe(1);
    expect(result.summary.accepted).toBe(1);
    expect(result.documents.map((document) => document.url).sort()).toEqual(
      [baseUrl, awardUrl].sort(),
    );

    const sourceRows = await db
      .select({ id: sources.id })
      .from(sources)
      .where(eq(sources.slug, sourceSlug));
    const sourceId = sourceRows[0]!.id;
    createdSourceId = sourceId;

    const documents = await db
      .select({ url: sourceDocuments.url, status: sourceDocuments.status })
      .from(sourceDocuments)
      .where(eq(sourceDocuments.source_id, sourceId));
    expect(documents).toHaveLength(2);
    expect(documents.every((document) => document.status === "parsed")).toBe(true);

    const saved = await db
      .select({ title: scholarships.title, status: scholarships.status })
      .from(scholarships)
      .where(eq(scholarships.source_id, sourceId));
    expect(saved).toHaveLength(1);
    expect(saved[0]?.title).toBe(`Zz Discovery Test Award ${suffix}`);
    expect(saved[0]?.status).toBe("active");

    const events = await db
      .select({ outcome: verificationEvents.outcome })
      .from(verificationEvents)
      .where(eq(verificationEvents.source_id, sourceId));
    expect(events).toHaveLength(1);
    expect(events[0]?.outcome).toBe("verified");

    await cleanup(db, sourceId);
    createdSourceId = null;
  });

  it("stops at the per-run page cap and records only the entry page", async () => {
    if (!database) return;
    const db = database.db;
    const fixed = new Date("2026-01-01T12:00:00.000Z");

    const candidates = JSON.parse(fixture("candidates.json")) as Array<{
      items: ScholarshipExtraction[];
    }>;
    const baseItem = candidates[0]!.items[0]!;
    const item: ScholarshipExtraction = {
      ...baseItem,
      title: `Zz Discovery Test Award ${suffix}`,
      source_url: awardUrl,
    };

    const result = await runPipelineJob({
      db,
      registry: [definition()],
      extractor: discoveryExtractor(item),
      maxPages: 1,
      now: () => fixed,
      fetchImpl: fetchFor(),
      sleep: async () => {},
    });

    expect(result.summary.crawled).toBe(1);
    expect(result.summary.candidates).toBe(0);
    expect(result.documents.map((document) => document.url)).toEqual([baseUrl]);

    const sourceRows = await db
      .select({ id: sources.id })
      .from(sources)
      .where(eq(sources.slug, sourceSlug));
    const sourceId = sourceRows[0]!.id;
    createdSourceId = sourceId;
    expect(
      await db
        .select({ id: scholarships.id })
        .from(scholarships)
        .where(eq(scholarships.source_id, sourceId)),
    ).toHaveLength(0);

    await cleanup(db, sourceId);
    createdSourceId = null;
  });
});
