/**
 * Scholarships, their eligibility block, evidence and deadline cycles.
 *
 * Nullable columns mean "unknown", never "no". `last_verified_at` records the
 * day the source page was actually fetched.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  date,
  index,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

import { tsvector } from "./custom.js";
import {
  awardTypeEnum,
  educationLevelEnum,
  effortLevelEnum,
  recurrenceEnum,
  scholarshipStatusEnum,
} from "./enums.js";
import { institutions, countries } from "./taxonomy.js";
import { sources } from "./sources.js";

export const scholarships = pgTable(
  "scholarships",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    provider_name: text("provider_name").notNull(),
    provider_country: char("provider_country", { length: 2 })
      .notNull()
      .references(() => countries.code, { onDelete: "restrict" }),
    provider_url: text("provider_url").notNull(),
    provider_institution_id: uuid("provider_institution_id").references(() => institutions.id, {
      onDelete: "set null",
    }),
    source_id: uuid("source_id").references(() => sources.id, { onDelete: "set null" }),
    source_url: text("source_url").notNull(),
    apply_url: text("apply_url"),
    award_type: awardTypeEnum("award_type").notNull(),
    amount_min: integer("amount_min"),
    amount_max: integer("amount_max"),
    currency: char("currency", { length: 3 }),
    value_text: text("value_text"),
    awards_count: integer("awards_count"),
    effort: effortLevelEnum("effort"),
    effort_hours_est: integer("effort_hours_est"),
    status: scholarshipStatusEnum("status").notNull(),
    recurrence: recurrenceEnum("recurrence").notNull().default("unknown"),
    next_deadline: date("next_deadline"),
    deadline_checked_at: timestamp("deadline_checked_at", { withTimezone: true }),
    confidence: real("confidence").notNull().default(0.5),
    last_verified_at: date("last_verified_at"),
    canonical_url: text("canonical_url").notNull(),
    canonical_hash: char("canonical_hash", { length: 64 }).notNull(),
    fingerprint: text("fingerprint").notNull(),
    embedding: vector("embedding", { dimensions: 1536 }),
    search_vector: tsvector("search_vector").generatedAlwaysAs(
      sql`to_tsvector('english', coalesce(title, '') || ' ' || coalesce(summary, '') || ' ' || coalesce(provider_name, ''))`,
    ),
    created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    deleted_at: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("scholarships_canonical_hash_idx").on(table.canonical_hash),
    check("scholarships_amount_order", sql`${table.amount_min} <= ${table.amount_max}`),
    check(
      "scholarships_amount_needs_currency",
      sql`(${table.amount_min} IS NULL AND ${table.amount_max} IS NULL) OR ${table.currency} IS NOT NULL`,
    ),
    check(
      "scholarships_value_text_length",
      sql`${table.value_text} IS NULL OR char_length(${table.value_text}) <= 300`,
    ),
    check("scholarships_confidence_range", sql`${table.confidence} >= 0 AND ${table.confidence} <= 1`),
    index("scholarships_status_deadline_idx").on(table.status, table.next_deadline),
    index("scholarships_deadline_idx").on(table.next_deadline),
    index("scholarships_amount_idx").on(table.amount_max),
    index("scholarships_effort_idx").on(table.effort),
    index("scholarships_provider_country_idx").on(table.provider_country),
    index("scholarships_search_idx").using("gin", table.search_vector),
    index("scholarships_title_trgm_idx").using("gin", sql`${table.title} gin_trgm_ops`),
  ],
);

export const scholarshipEligibility = pgTable(
  "scholarship_eligibility",
  {
    scholarship_id: uuid("scholarship_id")
      .primaryKey()
      .references(() => scholarships.id, { onDelete: "cascade" }),
    levels: educationLevelEnum("levels").array().notNull(),
    citizenship_in: char("citizenship_in", { length: 2 }).array().notNull(),
    citizenship_not_in: char("citizenship_not_in", { length: 2 }).array().notNull(),
    residency_in: char("residency_in", { length: 2 }).array().notNull(),
    study_countries: char("study_countries", { length: 2 }).array().notNull(),
    institutions: text("institutions").array().notNull(),
    disciplines: text("disciplines").array().notNull(),
    min_gpa: real("min_gpa"),
    gpa_scale: real("gpa_scale"),
    age_min: integer("age_min"),
    age_max: integer("age_max"),
    need_based: boolean("need_based"),
    merit_based: boolean("merit_based"),
    tags_required: text("tags_required").array().notNull(),
    tags_any: text("tags_any").array().notNull(),
    language: text("language").array().notNull(),
    notes: text("notes"),
  },
  (table) => [
    check("eligibility_age_order", sql`${table.age_min} <= ${table.age_max}`),
    index("eligibility_levels_idx").using("gin", table.levels),
    index("eligibility_citizenship_idx").using("gin", table.citizenship_in),
    index("eligibility_study_countries_idx").using("gin", table.study_countries),
    index("eligibility_disciplines_idx").using("gin", table.disciplines),
  ],
);

export const scholarshipEvidence = pgTable(
  "scholarship_evidence",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scholarship_id: uuid("scholarship_id")
      .notNull()
      .references(() => scholarships.id, { onDelete: "cascade" }),
    field_path: text("field_path").notNull(),
    snippet: text("snippet").notNull(),
    source_url: text("source_url").notNull(),
    content_hash: char("content_hash", { length: 64 }),
    captured_at: timestamp("captured_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("scholarship_evidence_field_idx").on(table.scholarship_id, table.field_path),
    check("scholarship_evidence_snippet_length", sql`char_length(${table.snippet}) <= 400`),
  ],
);

export const scholarshipCycles = pgTable(
  "scholarship_cycles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scholarship_id: uuid("scholarship_id")
      .notNull()
      .references(() => scholarships.id, { onDelete: "cascade" }),
    cycle_label: text("cycle_label").notNull(),
    opens_at: date("opens_at"),
    deadline_at: date("deadline_at"),
    status: scholarshipStatusEnum("status").notNull(),
    projected: boolean("projected").notNull().default(false),
    source_url: text("source_url"),
    created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("scholarship_cycles_label_idx").on(table.scholarship_id, table.cycle_label),
    index("scholarship_cycles_deadline_idx").on(table.deadline_at),
  ],
);
