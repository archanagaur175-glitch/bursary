import { getTableName } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import * as schema from "./schema/index.js";

const expectedTables = [
  "alert_digests",
  "application_notes",
  "application_tasks",
  "applications",
  "catalogue_merges",
  "countries",
  "disciplines",
  "institutions",
  "notifications",
  "profiles",
  "rate_limits",
  "reminders",
  "review_queue",
  "saved_filters",
  "saved_scholarships",
  "scholarship_cycles",
  "scholarship_eligibility",
  "scholarship_evidence",
  "scholarships",
  "source_documents",
  "sources",
  "verification_events",
];

const tables = [
  schema.alertDigests,
  schema.applicationNotes,
  schema.applicationTasks,
  schema.applications,
  schema.catalogueMerges,
  schema.countries,
  schema.disciplines,
  schema.institutions,
  schema.notifications,
  schema.profiles,
  schema.rateLimits,
  schema.reminders,
  schema.reviewQueue,
  schema.savedFilters,
  schema.savedScholarships,
  schema.scholarshipCycles,
  schema.scholarshipEligibility,
  schema.scholarshipEvidence,
  schema.scholarships,
  schema.sourceDocuments,
  schema.sources,
  schema.verificationEvents,
];

describe("database schema", () => {
  it("exposes every table under its snake_case name", () => {
    expect(tables.map((table) => getTableName(table)).sort()).toEqual(expectedTables);
  });

  it("keeps the scholarship amount contract aligned with the Zod schema", () => {
    expect(schema.scholarships.amount_max.columnType).toBe("PgInteger");
    expect(schema.scholarships.currency.columnType).toBe("PgChar");
    expect(schema.scholarships.last_verified_at.columnType).toBe("PgDateString");
  });

  it("stores the auth identifier as plain text for Better Auth", () => {
    expect(schema.profiles.user_id.columnType).toBe("PgText");
    expect(schema.profiles.user_id.primary).toBe(true);
  });
});
