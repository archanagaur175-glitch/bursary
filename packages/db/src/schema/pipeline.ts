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
