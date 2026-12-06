/**
 * Postgres enum types derived from the shared schema tuples.
 *
 * Deriving from `@bursary/schema` keeps the database and the Zod contracts in
 * lockstep: adding a value in one place is a type error everywhere else.
 */
import { pgEnum } from "drizzle-orm/pg-core";

import {
  APPLICATION_STAGES,
  AWARD_TYPES,
  DOCUMENT_PARSERS,
  DOCUMENT_STATUSES,
  EFFORT_LEVELS,
  EDUCATION_LEVELS,
  RECURRENCES,
  REMINDER_CHANNELS,
  REMINDER_STATUSES,
  REVIEW_REASONS,
  REVIEW_STATUSES,
  SCHOLARSHIP_STATUSES,
  SOURCE_ACTORS,
  SOURCE_KINDS,
  SOURCE_TIERS,
  VERIFICATION_OUTCOMES,
} from "@bursary/schema";

import { APPROVAL_STATUSES } from "@bursary/schema";

export const educationLevelEnum = pgEnum("education_level", EDUCATION_LEVELS);
export const awardTypeEnum = pgEnum("award_type", AWARD_TYPES);
export const effortLevelEnum = pgEnum("effort_level", EFFORT_LEVELS);
export const scholarshipStatusEnum = pgEnum("scholarship_status", SCHOLARSHIP_STATUSES);
export const recurrenceEnum = pgEnum("recurrence", RECURRENCES);
export const sourceKindEnum = pgEnum("source_kind", SOURCE_KINDS);
export const sourceTierEnum = pgEnum("source_tier", SOURCE_TIERS);
export const approvalStatusEnum = pgEnum("approval_status", APPROVAL_STATUSES);
export const documentParserEnum = pgEnum("document_parser", DOCUMENT_PARSERS);
export const documentStatusEnum = pgEnum("document_status", DOCUMENT_STATUSES);
export const verificationOutcomeEnum = pgEnum("verification_outcome", VERIFICATION_OUTCOMES);
export const sourceActorEnum = pgEnum("source_actor", SOURCE_ACTORS);
export const reviewReasonEnum = pgEnum("review_reason", REVIEW_REASONS);
export const reviewStatusEnum = pgEnum("review_status", REVIEW_STATUSES);
export const applicationStageEnum = pgEnum("application_stage", APPLICATION_STAGES);
export const reminderChannelEnum = pgEnum("reminder_channel", REMINDER_CHANNELS);
export const reminderStatusEnum = pgEnum("reminder_status", REMINDER_STATUSES);
