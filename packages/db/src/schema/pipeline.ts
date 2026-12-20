/**
 * Pipeline audit trail: every verification attempt and every item that needs
 * a human decision. These tables are append-only except for review status.
 */
import { sql } from "drizzle-orm";
import {
  char,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { scholarships } from "./scholarships.js";
import { sources } from "./sources.js";
import {
  reviewReasonEnum,
  reviewStatusEnum,
  sourceActorEnum,
  verificationOutcomeEnum,
} from "./enums.js";

export const verificationEvents = pgTable(
  "verification_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scholarship_id: uuid("scholarship_id").references(() => scholarships.id, {
      onDelete: "set null",
    }),
    source_id: uuid("source_id").references(() => sources.id, { onDelete: "set null" }),
    outcome: verificationOutcomeEnum("outcome").notNull(),
    http_status: integer("http_status"),
    content_hash: char("content_hash", { length: 64 }),
    confidence: real("confidence"),
    notes: text("notes"),
    actor: sourceActorEnum("actor").notNull().default("pipeline"),
    checked_at: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "verification_confidence_range",
      sql`${table.confidence} IS NULL OR (${table.confidence} >= 0 AND ${table.confidence} <= 1)`,
    ),
    index("verification_events_scholarship_idx").on(table.scholarship_id, table.checked_at),
    index("verification_events_source_idx").on(table.source_id, table.checked_at),
    index("verification_events_outcome_idx").on(table.outcome),
  ],
);

export const reviewQueue = pgTable(
  "review_queue",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scholarship_id: uuid("scholarship_id").references(() => scholarships.id, {
      onDelete: "cascade",
    }),
    source_id: uuid("source_id").references(() => sources.id, { onDelete: "set null" }),
    reason: reviewReasonEnum("reason").notNull(),
    status: reviewStatusEnum("status").notNull().default("pending"),
    notes: text("notes"),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
    resolved_by: text("resolved_by"),
    resolved_at: timestamp("resolved_at", { withTimezone: true }),
    created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("review_queue_status_idx").on(table.status, table.created_at),
    index("review_queue_reason_idx").on(table.reason),
    index("review_queue_scholarship_idx").on(table.scholarship_id),
  ],
);

/**
 * Audit record for every identity match the pipeline merged without human
 * review (CR-17 option B). The candidate was the same award as the published
 * scholarship, so it is not inserted; this row keeps what was merged and why.
 */
export const catalogueMerges = pgTable(
  "catalogue_merges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scholarship_id: uuid("scholarship_id")
      .notNull()
      .references(() => scholarships.id, { onDelete: "cascade" }),
    source_id: uuid("source_id").references(() => sources.id, { onDelete: "set null" }),
    candidate_url: text("candidate_url").notNull(),
    candidate_title: text("candidate_title").notNull(),
    matched_url: text("matched_url"),
    reason: text("reason").notNull(),
    similarity: real("similarity"),
    merged_at: timestamp("merged_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("catalogue_merges_scholarship_url_idx").on(table.scholarship_id, table.candidate_url),
    index("catalogue_merges_scholarship_idx").on(table.scholarship_id, table.merged_at),
    check(
      "catalogue_merges_reason_valid",
      sql`${table.reason} IN ('canonical_url', 'fingerprint', 'trigram')`,
    ),
    check(
      "catalogue_merges_similarity_range",
      sql`${table.similarity} IS NULL OR (${table.similarity} >= 0 AND ${table.similarity} <= 1)`,
    ),
    check(
      "catalogue_merges_text_length",
      sql`char_length(${table.candidate_url}) <= 2048 AND char_length(${table.candidate_title}) <= 300 AND (${table.matched_url} IS NULL OR char_length(${table.matched_url}) <= 2048)`,
    ),
  ],
);
