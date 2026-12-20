import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import { and, eq, sql } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import {
  catalogueMerges,
  createDatabase,
  requireDatabaseUrl,
  reviewQueue,
  scholarshipCycles,
  scholarshipEligibility,
  scholarshipEvidence,
  scholarships,
  sourceDocuments,
  sources,
  verificationEvents,
} from "@bursary/db";
import { sourceDefinitionSchema } from "@bursary/schema";

import { dedupeCandidate } from "../dedupe/dedupe.js";
import { sha256Hex } from "../dedupe/canonical.js";
import { MockExtractor, type MockPage } from "../extract/mock.js";
import { hashBody } from "../fetch/document.js";
import type { CrawlOutcome } from "../crawl.js";
import { parseSourceRegistry } from "../sources.js";
import { classifyCrawl } from "./documents.js";
import { rolloverCatalogue } from "./rollover.js";
import { runPipelineJob } from "./run.js";
import { sourceRowValues } from "./sources.js";
import type { PipelineDatabase } from "./types.js";
import { writeCatalogueMerge, writeReviewItem } from "./write.js";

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

function read(name: string): string {
  return readFileSync(new URL(`../../fixtures/e2e/${name}`, import.meta.url), "utf8");
}

const userAgent = "BursaryBot/0.1 (+https://example.org; test)";

function definition(baseUrl: string, slug: string) {
  return sourceDefinitionSchema.parse({
    slug,
    name: "Job Test Source",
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
    discovery: "manual",
    notes: null,
  });
}

function stubFetch(html: string): typeof fetch {
  return (async (input: Parameters<typeof fetch>[0]) => {
    const url = input instanceof URL ? input : new URL(String(input));
    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /", {
        status: 200,
        headers: { "content-type": "text/plain" },
      });
    }
    return new Response(html, {
      status: 200,
      headers: {
        "content-type": "text/html",
        etag: '"job-v1"',
        "last-modified": "Mon, 07 Dec 2026 12:00:00 GMT",
      },
    });
  }) as typeof fetch;
}

function outcome(overrides: Partial<CrawlOutcome>): CrawlOutcome {
  return {
    source: "example-source",
    url: "https://example.org/scholarships",
    finalUrl: "https://example.org/scholarships",
    robots: {
      fetched: true,
      allowed: true,
      crawlDelayMs: null,
      notes: "allowed",
    },
    status: 200,
    notModified: false,
    contentHash: "a".repeat(64),
    etag: '"v1"',
    lastModified: null,
    fetchedAt: "2026-12-15T10:00:00.000Z",
    body: "<html>ok</html>",
    error: null,
    ...overrides,
  };
}

describe("pipeline job helpers", () => {
  it("maps a validated registry entry onto a sources row", () => {
    const parsed = parseSourceRegistry([
      {
        slug: "example-source",
        name: "Example Source",
        kind: "catalogue",
        tier: "A",
        country: null,
        base_url: "https://example.org/scholarships",
        robots_url: "https://example.org/robots.txt",
        tos_url: null,
        enabled: true,
        approval_status: "approved",
        approved_at: "2026-12-07T12:00:00Z",
        approved_by: "archanagaur175-glitch",
        robots_findings: "allowed",
        tos_findings: "allowed",
        rate_limit_ms: 1500,
        user_agent: userAgent,
        discovery: "manual",
        notes: null,
      },
    ]);
    const now = new Date("2026-12-15T00:00:00.000Z");
    const row = sourceRowValues(parsed[0]!, now);

    expect(row.slug).toBe("example-source");
    expect(row.approved_at).toEqual(new Date("2026-12-07T12:00:00Z"));
    expect(row.rate_limit_ms).toBe(1500);
    expect(row.updated_at).toBe(now);
  });

  it("classifies crawl outcomes into document states", () => {
    expect(classifyCrawl(outcome({})).outcome).toBe("parsed");
    expect(classifyCrawl(outcome({ status: 304, notModified: true, body: null })).outcome).toBe(
      "unchanged",
    );
    expect(
      classifyCrawl(
        outcome({
          robots: { fetched: true, allowed: false, crawlDelayMs: null, notes: "blocked" },
          body: null,
          error: "robots.txt disallows this path",
        }),
      ),
    ).toEqual({
      outcome: "skipped",
      documentStatus: "skipped",
      error: "robots.txt disallows this path",
    });
    expect(classifyCrawl(outcome({ status: 404, body: null, contentHash: null }))).toEqual({
      outcome: "failed",
      documentStatus: "failed",
      error: "HTTP 404",
    });
    expect(
      classifyCrawl(
        outcome({ status: null, body: null, contentHash: null, error: "network down" }),
      ),
    ).toEqual({ outcome: "failed", documentStatus: "failed", error: "network down" });
  });
});

const database = openDatabase();
const ready = await hasSchema();
const suffix = randomUUID().slice(0, 8);
const sourceSlug = `job-test-${suffix}`;
const testUrl = `https://example.org/job-tests/${suffix}/global`;
let createdSourceId: string | null = null;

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

async function cleanupSchemaSource(db: PipelineDatabase, sourceId: string) {
  await db.delete(scholarships).where(eq(scholarships.source_id, sourceId));
  await db.delete(reviewQueue).where(eq(reviewQueue.source_id, sourceId));
  await db.delete(verificationEvents).where(eq(verificationEvents.source_id, sourceId));
  await db.delete(sources).where(eq(sources.id, sourceId));
}

describe.skipIf(!ready)("scheduled pipeline job", { timeout: 30_000 }, () => {
  it("crawls, verifies, persists and rolls over against Postgres", async () => {
    if (!database) return;
    const db = database.db;
    const fixed = new Date("2026-01-01T12:00:00.000Z");

    const basePages = JSON.parse(read("candidates.json")) as MockPage[];
    const baseItem = basePages[0]!.items[0]!;
    const html = read("global.html");
    const pages: MockPage[] = [
      {
        url: testUrl,
        items: [
          {
            ...baseItem,
            title: `Zz Job Test Global Scholarship ${suffix}`,
            source_url: testUrl,
          },
        ],
      },
    ];
    const source = definition(testUrl, sourceSlug);

    const first = await runPipelineJob({
      db,
      registry: [source],
      extractor: new MockExtractor(pages),
      now: () => fixed,
      fetchImpl: stubFetch(html),
      sleep: async () => {},
    });

    expect(first.asOf).toBe("2026-01-01");
    expect(first.summary.crawled).toBe(1);
    expect(first.summary.parsed).toBe(1);
    expect(first.summary.candidates).toBe(1);
    expect(first.summary.accepted).toBe(1);

    const sourceRows = await db
      .select({ id: sources.id, enabled: sources.enabled })
      .from(sources)
      .where(eq(sources.slug, sourceSlug));
    expect(sourceRows).toHaveLength(1);
    const sourceId = sourceRows[0]!.id;
    createdSourceId = sourceId;
    expect(sourceRows[0]?.enabled).toBe(true);

    const documentRows = await db
      .select()
      .from(sourceDocuments)
      .where(eq(sourceDocuments.source_id, sourceId));
    expect(documentRows).toHaveLength(1);
    expect(documentRows[0]?.status).toBe("parsed");
    expect(documentRows[0]?.content_hash).toBe(hashBody(html));
    expect(documentRows[0]?.etag).toBe('"job-v1"');
    expect(documentRows[0]?.http_status).toBe(200);

    const scholarshipRows = await db
      .select()
      .from(scholarships)
      .where(eq(scholarships.source_id, sourceId));
    expect(scholarshipRows).toHaveLength(1);
    const saved = scholarshipRows[0]!;
    expect(saved.title).toBe(`Zz Job Test Global Scholarship ${suffix}`);
    expect(saved.status).toBe("active");
    expect(saved.last_verified_at).toBe("2026-01-01");
    expect(saved.confidence).toBeGreaterThanOrEqual(0.8);
    expect(saved.canonical_hash).toBe(sha256Hex(testUrl));

    const eligibilityRows = await db
      .select()
      .from(scholarshipEligibility)
      .where(eq(scholarshipEligibility.scholarship_id, saved.id));
    expect(eligibilityRows[0]?.levels).toEqual(["pg"]);
    expect(eligibilityRows[0]?.citizenship_not_in).toEqual(["US"]);

    const evidenceRows = await db
      .select()
      .from(scholarshipEvidence)
      .where(eq(scholarshipEvidence.scholarship_id, saved.id));
    expect(evidenceRows.length).toBeGreaterThan(0);
    expect(evidenceRows.every((row) => row.content_hash === hashBody(html))).toBe(true);

    const eventRows = await db
      .select()
      .from(verificationEvents)
      .where(eq(verificationEvents.source_id, sourceId));
    expect(eventRows).toHaveLength(1);
    expect(eventRows[0]?.scholarship_id).toBe(saved.id);
    expect(eventRows[0]?.outcome).toBe("verified");
    expect(eventRows[0]?.confidence).toBeGreaterThanOrEqual(0.8);

    // Second run: the same page is deduped on its canonical URL and queued for
    // review only when a near-duplicate appears.
    const second = await runPipelineJob({
      db,
      registry: [source],
      extractor: new MockExtractor(pages),
      now: () => fixed,
      fetchImpl: stubFetch(html),
      sleep: async () => {},
    });
    expect(second.summary.accepted).toBe(0);
    expect(second.summary.duplicates).toBe(1);
    const merged = await db
      .select()
      .from(catalogueMerges)
      .where(eq(catalogueMerges.scholarship_id, saved.id));
    expect(merged).toHaveLength(1);
    expect(merged[0]?.reason).toBe("canonical_url");
    expect(merged[0]?.candidate_url).toBe(testUrl);
    expect(merged[0]?.candidate_title).toBe(`Zz Job Test Global Scholarship ${suffix}`);
    expect(merged[0]?.matched_url).toBe(testUrl);
    expect(merged[0]?.similarity).toBe(1);
    expect(merged[0]?.source_id).toBe(sourceId);

    // A trigram merge is recorded once per candidate URL as well.
    const trigramUrl = `https://example.org/job-tests/${suffix}/trigram-duplicate`;
    const trigram = await writeCatalogueMerge({
      db,
      scholarshipId: saved.id,
      sourceId,
      candidateUrl: trigramUrl,
      candidateTitle: `Zz Job Test Global Scholarship ${suffix} 2027`,
      matchedUrl: testUrl,
      reason: "trigram",
      similarity: 0.95,
      mergedAt: fixed,
    });
    expect(trigram.inserted).toBe(true);
    const trigramAgain = await writeCatalogueMerge({
      db,
      scholarshipId: saved.id,
      sourceId,
      candidateUrl: trigramUrl,
      candidateTitle: `Zz Job Test Global Scholarship ${suffix} 2027`,
      matchedUrl: testUrl,
      reason: "trigram",
      similarity: 0.95,
      mergedAt: fixed,
    });
    expect(trigramAgain.inserted).toBe(false);
    expect(
      await db
        .select({ id: catalogueMerges.id })
        .from(catalogueMerges)
        .where(eq(catalogueMerges.scholarship_id, saved.id)),
    ).toHaveLength(2);

    expect(
      await db
        .select({ id: scholarships.id })
        .from(scholarships)
        .where(eq(scholarships.source_id, sourceId)),
    ).toHaveLength(1);
    const documentsAfter = await db
      .select({ id: sourceDocuments.id })
      .from(sourceDocuments)
      .where(eq(sourceDocuments.source_id, sourceId));
    expect(documentsAfter).toHaveLength(1);

    const duplicate = dedupeCandidate(
      {
        slug: "candidate",
        // One word apart from the stored row: a near duplicate, not an identity.
        title: `Zz Job Test Worldwide Scholarship ${suffix}`,
        provider_name: baseItem.provider_name,
        provider_country: baseItem.provider_country,
        source_url: `https://example.org/job-tests/${suffix}/review`,
      },
      [
        {
          slug: saved.slug,
          title: saved.title,
          provider_name: saved.provider_name,
          provider_country: saved.provider_country,
          source_url: saved.source_url,
        },
      ],
      { sourceSlug },
    );
    expect(duplicate.kind).toBe("review");
    const item = duplicate.reviewItem;
    expect(item).not.toBeNull();

    const queued = await writeReviewItem({
      db,
      item: item!,
      sourceId,
      scholarshipId: saved.id,
    });
    expect(queued.inserted).toBe(true);
    const again = await writeReviewItem({
      db,
      item: item!,
      sourceId,
      scholarshipId: saved.id,
    });
    expect(again.inserted).toBe(false);
    expect(again.id).toBe(queued.id);
    const reviewRows = await db
      .select()
      .from(reviewQueue)
      .where(and(eq(reviewQueue.source_id, sourceId), eq(reviewQueue.id, queued.id!)));
    expect(reviewRows).toHaveLength(1);
    expect(reviewRows[0]?.reason).toBe("duplicate");
    expect(reviewRows[0]?.status).toBe("pending");

    // A passed annual deadline rolls over into closed + projected cycles once.
    const rolloverUrl = `https://example.org/job-tests/${suffix}/rollover`;
    const rolloverSlug = `rollover-test-${suffix}`;
    const [inserted] = await db
      .insert(scholarships)
      .values({
        slug: rolloverSlug,
        title: "Synthetic Rollover Row",
        summary: "A row inserted to prove the rollover writes.",
        provider_name: "Example University",
        provider_country: "GB",
        provider_url: "https://example.org",
        source_id: sourceId,
        source_url: rolloverUrl,
        award_type: "grant",
        effort: "no_essay",
        status: "active",
        recurrence: "annual",
        next_deadline: "2020-01-01",
        canonical_url: rolloverUrl,
        canonical_hash: sha256Hex(rolloverUrl),
        fingerprint: rolloverSlug,
      })
      .returning({ id: scholarships.id });
    const rolloverId = inserted!.id;

    const rolled = await rolloverCatalogue(db, "2026-01-01", fixed);
    expect(rolled.changes).toBeGreaterThanOrEqual(1);
    expect(rolled.cycles).toBeGreaterThanOrEqual(2);

    const after = await db
      .select({ status: scholarships.status })
      .from(scholarships)
      .where(eq(scholarships.id, rolloverId));
    expect(after[0]?.status).toBe("expected");

    const cycles = await db
      .select({ label: scholarshipCycles.cycle_label, projected: scholarshipCycles.projected })
      .from(scholarshipCycles)
      .where(eq(scholarshipCycles.scholarship_id, rolloverId));
    expect(cycles.map((cycle) => cycle.label).sort()).toEqual(["annual 2020", "annual 2027"]);
    expect(cycles.find((cycle) => cycle.projected)?.label).toBe("annual 2027");

    const repeat = await rolloverCatalogue(db, "2026-01-01", fixed);
    expect(repeat.changes).toBe(0);
    expect(repeat.cycles).toBe(0);

    await cleanupSchemaSource(db, sourceId);
    createdSourceId = null;
  });
});
