/**
 * Source registry and per-URL crawl state.
 *
 * `sources` mirrors `sources.seed.yaml`. A row may exist while disabled: that
 * is the normal state until a human signs off on robots.txt and the ToS.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { countries } from "./taxonomy.js";
import {
  approvalStatusEnum,
  documentParserEnum,
  documentStatusEnum,
  sourceKindEnum,
  sourceTierEnum,
} from "./enums.js";

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    kind: sourceKindEnum("kind").notNull(),
    tier: sourceTierEnum("tier").notNull(),
    country: char("country", { length: 2 }).references(() => countries.code, {
      onDelete: "set null",
    }),
    base_url: text("base_url").notNull(),
    robots_url: text("robots_url"),
    tos_url: text("tos_url"),
    enabled: boolean("enabled").notNull().default(false),
    approval_status: approvalStatusEnum("approval_status").notNull().default("pending"),
    approved_at: timestamp("approved_at", { withTimezone: true }),
    approved_by: text("approved_by"),
    robots_findings: text("robots_findings"),
    tos_findings: text("tos_findings"),
    rate_limit_ms: integer("rate_limit_ms").notNull().default(1000),
    user_agent: text("user_agent").notNull(),
    discovery: text("discovery").notNull().default("manual"),
    notes: text("notes"),
    created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updated_at: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("sources_rate_limit_min", sql`${table.rate_limit_ms} >= 1000`),
    check(
      "sources_enabled_requires_approval",
      sql`${table.enabled} = false OR ${table.approval_status} = 'approved'`,
    ),
    index("sources_enabled_idx").on(table.enabled),
    index("sources_tier_idx").on(table.tier),
  ],
);

export const sourceDocuments = pgTable(
  "source_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source_id: uuid("source_id")
      .notNull()
      .references(() => sources.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    url_hash: char("url_hash", { length: 64 }).notNull(),
    canonical_url: text("canonical_url"),
    content_hash: char("content_hash", { length: 64 }),
    etag: text("etag"),
    last_modified: text("last_modified"),
    http_status: integer("http_status"),
    parser: documentParserEnum("parser").notNull().default("html"),
    status: documentStatusEnum("status").notNull().default("pending"),
    error: text("error"),
    fetched_at: timestamp("fetched_at", { withTimezone: true }),
    created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("source_documents_source_url_idx").on(table.source_id, table.url_hash),
    index("source_documents_content_hash_idx").on(table.content_hash),
    index("source_documents_status_idx").on(table.status),
  ],
);
