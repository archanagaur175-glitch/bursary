/**
 * `source_documents` is the crawl state for the scheduled job (D014).
 *
 * Validators and the last content hash come from the table instead of a local
 * JSON file, so a fresh CI runner still revalidates with `If-None-Match` and a
 * failed fetch never erases the last known content hash or fetch date.
 */
import { and, eq } from "drizzle-orm";

import { sourceDocuments } from "@bursary/db";
import type { DocumentStatus } from "@bursary/schema";

import type { CrawlOutcome } from "../crawl.js";
import { canonicalUrl, sha256Hex } from "../dedupe/canonical.js";
import type { DocumentState } from "../fetch/state.js";
import type { DocumentOutcome, PipelineDatabase } from "./types.js";

export function sourceDocumentUrlHash(url: string): string {
  return sha256Hex(url);
}

export async function loadDocumentState(
  db: PipelineDatabase,
  sourceId: string,
  url: string,
): Promise<DocumentState | undefined> {
  const rows = await db
    .select({
      url: sourceDocuments.url,
      etag: sourceDocuments.etag,
      lastModified: sourceDocuments.last_modified,
      contentHash: sourceDocuments.content_hash,
      httpStatus: sourceDocuments.http_status,
      fetchedAt: sourceDocuments.fetched_at,
    })
    .from(sourceDocuments)
    .where(
      and(
        eq(sourceDocuments.source_id, sourceId),
        eq(sourceDocuments.url_hash, sourceDocumentUrlHash(url)),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row?.contentHash) return undefined;

  return {
    url: row.url,
    etag: row.etag,
    lastModified: row.lastModified,
    contentHash: row.contentHash,
    httpStatus: row.httpStatus ?? 0,
    fetchedAt: row.fetchedAt?.toISOString() ?? "",
  };
}

export interface CrawlClassification {
  outcome: DocumentOutcome;
  documentStatus: DocumentStatus;
  error: string | null;
}

export function classifyCrawl(outcome: CrawlOutcome): CrawlClassification {
  if (outcome.error !== null) {
    return outcome.robots.allowed === false
      ? { outcome: "skipped", documentStatus: "skipped", error: outcome.error }
      : { outcome: "failed", documentStatus: "failed", error: outcome.error };
  }

  if (outcome.notModified) {
    return { outcome: "unchanged", documentStatus: "skipped", error: null };
  }

  if (
    outcome.status !== null &&
    outcome.status >= 200 &&
    outcome.status < 300 &&
    outcome.body !== null
  ) {
    return { outcome: "parsed", documentStatus: "parsed", error: null };
  }

  return {
    outcome: "failed",
    documentStatus: "failed",
    error: `HTTP ${outcome.status ?? "no response"}`,
  };
}

export interface SourceDocumentWrite {
  db: PipelineDatabase;
  sourceId: string;
  outcome: CrawlOutcome;
  classification: CrawlClassification;
}

export async function upsertSourceDocument(input: SourceDocumentWrite): Promise<void> {
  const { db, sourceId, outcome, classification } = input;
  const urlHash = sourceDocumentUrlHash(outcome.url);

  const values = {
    source_id: sourceId,
    url: outcome.url,
    url_hash: urlHash,
    canonical_url: canonicalUrl(outcome.url),
    content_hash: outcome.contentHash,
    etag: outcome.etag,
    last_modified: outcome.lastModified,
    http_status: outcome.status,
    parser: "html" as const,
    status: classification.documentStatus,
    error: classification.error === null ? null : classification.error.slice(0, 2000),
    fetched_at: outcome.fetchedAt === null ? null : new Date(outcome.fetchedAt),
  };

  // A failed fetch keeps the last known validators, hash and fetch date.
  const update: Partial<typeof sourceDocuments.$inferInsert> = { ...values };
  if (outcome.contentHash === null) delete update.content_hash;
  if (outcome.etag === null) delete update.etag;
  if (outcome.lastModified === null) delete update.last_modified;
  if (outcome.status === null) delete update.http_status;
  if (outcome.fetchedAt === null) delete update.fetched_at;

  await db
    .insert(sourceDocuments)
    .values(values)
    .onConflictDoUpdate({
      target: [sourceDocuments.source_id, sourceDocuments.url_hash],
      set: update,
    });
}
