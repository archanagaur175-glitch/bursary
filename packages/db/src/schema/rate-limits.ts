/**
 * Shared fixed-window rate-limit counters.
 *
 * One row per scope and bucket. `reset_at` is the end of the current window;
 * an expired row is overwritten in place by the next atomic upsert for its
 * bucket, so limits hold across instances and restarts.
 */
import { index, integer, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

export const rateLimits = pgTable(
  "rate_limits",
  {
    scope: text("scope").notNull(),
    bucket: text("bucket").notNull(),
    count: integer("count").notNull(),
    reset_at: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({
      name: "rate_limits_scope_bucket_pk",
      columns: [table.scope, table.bucket],
    }),
    index("rate_limits_reset_at_idx").on(table.reset_at),
  ],
);
