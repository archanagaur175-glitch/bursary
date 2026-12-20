/**
 * Pipeline contracts shared with the database: the source registry, the
 * per-source approval record, verification events and review-queue items.
 *
 * A source cannot be enabled and approved at the same time as `pending`:
 * the constitution requires a human sign-off on robots.txt and ToS first.
 */
import { z } from "./zod.js";

import { httpUrl, iso2Code, slug, timestamp, dateOnly } from "./common.js";
import { scholarshipExtractionSchema } from "./scholarship.js";
import {
  REVIEW_REASONS,
  REVIEW_STATUSES,
  SOURCE_ACTORS,
  SOURCE_KINDS,
  SOURCE_TIERS,
  VERIFICATION_OUTCOMES,
} from "./enums.js";

export const APPROVAL_STATUSES = ["pending", "approved", "rejected"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const sourceDefinitionSchema = z
  .strictObject({
    slug,
    name: z.string().trim().min(1).max(160),
    kind: z.enum(SOURCE_KINDS),
    tier: z.enum(SOURCE_TIERS),
    country: iso2Code.nullable().default(null),
    base_url: httpUrl,
    robots_url: httpUrl.nullable().default(null),
    tos_url: httpUrl.nullable().default(null),
    /** Sources stay off until a human approves robots.txt and ToS. */
    enabled: z.boolean().default(false),
    approval_status: z.enum(APPROVAL_STATUSES).default("pending"),
    approved_at: timestamp.nullable().default(null),
    approved_by: z.string().trim().max(80).nullable().default(null),
    robots_findings: z.string().trim().max(2000).nullable().default(null),
    tos_findings: z.string().trim().max(2000).nullable().default(null),
    rate_limit_ms: z.number().int().min(1000).max(60_000).default(1000),
    user_agent: z.string().trim().min(10).max(300),
    discovery: z.enum(["sitemap", "catalogue", "rss", "jsonld", "manual"]).default("manual"),
    notes: z.string().trim().max(2000).nullable().default(null),
  })
  .refine((source) => source.enabled === false || source.approval_status === "approved", {
    message: "A source can only be enabled once its approval_status is approved",
    path: ["enabled"],
  });

export type SourceDefinition = z.infer<typeof sourceDefinitionSchema>;

export const sourceRegistrySchema = z
  .array(sourceDefinitionSchema)
  .refine(
    (sources) => new Set(sources.map((source) => source.slug)).size === sources.length,
    { message: "Source slugs must be unique" },
  );

export type SourceRegistry = z.infer<typeof sourceRegistrySchema>;

export const verificationEventSchema = z.strictObject({
  source_slug: slug,
  checked_at: timestamp,
  outcome: z.enum(VERIFICATION_OUTCOMES),
  http_status: z.number().int().min(100).max(599).nullable().default(null),
  content_hash: z.string().regex(/^[a-f0-9]{64}$/).nullable().default(null),
  confidence: z.number().min(0).max(1).nullable().default(null),
  notes: z.string().trim().max(2000).nullable().default(null),
  actor: z.enum(SOURCE_ACTORS).default("pipeline"),
});

export type VerificationEvent = z.infer<typeof verificationEventSchema>;

export const reviewItemSchema = z.strictObject({
  reason: z.enum(REVIEW_REASONS),
  status: z.enum(REVIEW_STATUSES).default("pending"),
  scholarship_slug: slug.nullable().default(null),
  source_slug: slug.nullable().default(null),
  notes: z.string().trim().max(2000).nullable().default(null),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export type ReviewItem = z.infer<typeof reviewItemSchema>;

/**
 * The verified candidate carried inside a queued review item's payload.
 *
 * Under CR-17 option B an uncertain candidate is queued with everything needed
 * to publish it later: approving the queue row writes this record. A manual
 * queue row without a candidate stays resolve-only.
 */
export const queuedCandidateSchema = z.strictObject({
  record: scholarshipExtractionSchema,
  confidence: z.number().min(0).max(1),
  content_hash: z.string().regex(/^[a-f0-9]{64}$/).nullable().default(null),
  checked_at: timestamp,
  fetched_at: dateOnly,
  source_slug: slug,
});

export type QueuedCandidate = z.infer<typeof queuedCandidateSchema>;

/** Confidence is deliberately coarse: it drives review routing, not ranking. */
export function confidenceBand(confidence: number): "low" | "medium" | "high" {
  if (confidence < 0.5) return "low";
  if (confidence < 0.8) return "medium";
  return "high";
}
