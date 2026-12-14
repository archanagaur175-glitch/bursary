/**
 * The tracker contract: one application row per user and scholarship.
 *
 * Saving an award creates a row in its first stage, so a bookmark and a
 * submitted application share one record instead of two tables that could
 * disagree. `stage` is the only field a client may move; `deadline` is the
 * provider's stated date copied at save time and is never rewritten by a stage
 * change, so rolling the catalogue forward cannot silently move a goal the
 * applicant set (D020).
 */
import { z } from "./zod.js";

import { dateOnly, slug, timestamp } from "./common.js";
import { APPLICATION_STAGES } from "./enums.js";

export const applicationStageSchema = z.enum(APPLICATION_STAGES);

/** A stored application id; a malformed id is a 404, not a database error. */
export const applicationIdSchema = z.uuid();

export const saveApplicationInputSchema = z.strictObject({
  scholarshipSlug: slug,
  stage: applicationStageSchema.default("saved"),
});

export type SaveApplicationInput = z.infer<typeof saveApplicationInputSchema>;

/** A stage move. The row's identity and scholarship never change. */
export const applicationStagePatchSchema = z.strictObject({
  stage: applicationStageSchema,
});

export type ApplicationStagePatch = z.infer<typeof applicationStagePatchSchema>;

export const applicationSchema = z.strictObject({
  id: applicationIdSchema,
  scholarshipId: applicationIdSchema,
  scholarshipSlug: slug,
  scholarshipTitle: z.string().trim().min(1),
  stage: applicationStageSchema,
  priority: z.number().int().min(-32768).max(32767),
  deadline: dateOnly.nullable(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export type Application = z.infer<typeof applicationSchema>;
