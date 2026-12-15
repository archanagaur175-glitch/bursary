/**
 * Saved filters and the alert digest they produce.
 *
 * A saved filter is the canonical filter object (D029), so a link, a saved row
 * and a digest all describe the same query. `query` is nullable on read because
 * a stored object written against an older contract may no longer parse: the
 * row is kept so its name and delete control still work, and the interface says
 * plainly that it cannot be applied rather than showing a filter nobody chose.
 *
 * A digest is a period, not a stream: `period_start`/`period_end` make a send
 * idempotent for a day (the table has a unique index on the pair), and the
 * payload carries exactly what the email said.
 */
import { z } from "./zod.js";

import { dateOnly, timestamp } from "./common.js";
import { scholarshipFilterSchema } from "./filter.js";

export const savedFilterIdSchema = z.uuid();

export const savedFilterNameSchema = z.string().trim().min(1).max(80);

/** What the save form sends: a name and the canonical filter it was looking at. */
export const savedFilterInputSchema = z.strictObject({
  name: savedFilterNameSchema,
  query: scholarshipFilterSchema,
});

export type SavedFilterInput = z.infer<typeof savedFilterInputSchema>;

export const savedFilterAlertsPatchSchema = z.strictObject({
  id: savedFilterIdSchema,
  alertsEnabled: z.boolean(),
});

export type SavedFilterAlertsPatch = z.infer<typeof savedFilterAlertsPatchSchema>;

export const savedFilterSchema = z.strictObject({
  id: savedFilterIdSchema,
  name: savedFilterNameSchema,
  /** Null means the stored object no longer matches the contract. */
  query: scholarshipFilterSchema.nullable(),
  alertsEnabled: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export type SavedFilter = z.infer<typeof savedFilterSchema>;

export const digestItemSchema = z.strictObject({
  slug: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  providerName: z.string().min(1).max(300),
  deadline: dateOnly.nullable(),
});

export type DigestItem = z.infer<typeof digestItemSchema>;

export const digestPayloadSchema = z.strictObject({
  filterName: savedFilterNameSchema,
  periodStart: dateOnly,
  periodEnd: dateOnly,
  items: z.array(digestItemSchema).max(100),
  total: z.number().int().nonnegative(),
});

export type DigestPayload = z.infer<typeof digestPayloadSchema>;

/** The one-line summary beside a saved filter; null when the payload is unreadable. */
export const digestSummarySchema = z.strictObject({
  periodEnd: dateOnly,
  sentAt: timestamp,
  total: z.number().int().nonnegative().nullable(),
});

export type DigestSummary = z.infer<typeof digestSummarySchema>;
