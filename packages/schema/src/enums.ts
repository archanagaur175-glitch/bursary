/**
 * Canonical enums shared by the database, pipeline and web app.
 *
 * These tuples are the single source of truth: Drizzle `pgEnum` definitions and
 * every Zod schema derive from them, so a value can never drift between layers.
 */

export const EDUCATION_LEVELS = ["hs", "ug", "pg", "phd"] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export const AWARD_TYPES = [
  "one_time",
  "renewable",
  "full_ride",
  "tuition_only",
  "stipend",
  "fellowship",
  "grant",
] as const;
export type AwardType = (typeof AWARD_TYPES)[number];

export const EFFORT_LEVELS = [
  "no_essay",
  "short_form",
  "essay",
  "essay_refs",
  "full_portfolio",
] as const;
export type EffortLevel = (typeof EFFORT_LEVELS)[number];

/**
 * Languages the onboarding form offers as languages of study (ISO 639-1).
 * Award `language` values stay free text; the matcher compares them
 * case-insensitively, so a stated code not offered here still appears in the
 * explanation rather than being dropped.
 */
export const STUDY_LANGUAGES = [
  "ar",
  "de",
  "en",
  "es",
  "fr",
  "it",
  "ja",
  "ko",
  "nl",
  "pt",
  "ru",
  "zh",
] as const;
export type StudyLanguage = (typeof STUDY_LANGUAGES)[number];

export const SCHOLARSHIP_STATUSES = [
  "active",
  "upcoming",
  "rolling",
  "closed",
  "expected",
  "unverified",
] as const;
export type ScholarshipStatus = (typeof SCHOLARSHIP_STATUSES)[number];

export const RECURRENCES = ["annual", "biannual", "rolling", "one_time", "unknown"] as const;
export type Recurrence = (typeof RECURRENCES)[number];

export const VERIFICATION_OUTCOMES = [
  "verified",
  "changed",
  "unreachable",
  "extracted",
  "rejected",
] as const;
export type VerificationOutcome = (typeof VERIFICATION_OUTCOMES)[number];

export const REVIEW_REASONS = [
  "duplicate",
  "low_confidence",
  "missing_evidence",
  "changed",
  "manual",
] as const;
export type ReviewReason = (typeof REVIEW_REASONS)[number];

export const REVIEW_STATUSES = ["pending", "approved", "rejected", "merged"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const SOURCE_KINDS = [
  "catalogue",
  "database",
  "university",
  "government",
  "foundation",
] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

export const SOURCE_TIERS = ["A", "B", "C"] as const;
export type SourceTier = (typeof SOURCE_TIERS)[number];

export const DOCUMENT_PARSERS = ["jsonld", "rss", "html"] as const;
export type DocumentParser = (typeof DOCUMENT_PARSERS)[number];

export const DOCUMENT_STATUSES = ["pending", "parsed", "failed", "skipped"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const APPLICATION_STAGES = [
  "saved",
  "preparing",
  "submitted",
  "interview",
  "offer",
  "rejected",
  "withdrawn",
] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export const REMINDER_CHANNELS = ["email", "in_app"] as const;
export type ReminderChannel = (typeof REMINDER_CHANNELS)[number];

export const REMINDER_STATUSES = ["scheduled", "sent", "failed", "cancelled"] as const;
export type ReminderStatus = (typeof REMINDER_STATUSES)[number];

export const FILTER_SORTS = ["deadline", "amount", "effort", "newest", "relevance"] as const;
export type FilterSort = (typeof FILTER_SORTS)[number];

export const SOURCE_ACTORS = ["seed", "pipeline", "admin"] as const;
export type SourceActor = (typeof SOURCE_ACTORS)[number];
