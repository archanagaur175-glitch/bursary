import { describe, expect, it } from "vitest";

import { DEFAULT_FILTER, scholarshipFilterSchema } from "./filter.js";
import {
  digestItemSchema,
  digestPayloadSchema,
  digestSummarySchema,
  savedFilterAlertsPatchSchema,
  savedFilterInputSchema,
  savedFilterSchema,
} from "./saved-filter.js";

const id = "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d";

const filter = scholarshipFilterSchema.parse({ levels: ["pg"], studyCountries: ["DE"] });

describe("saved filter contract", () => {
  it("needs a name and the canonical filter object", () => {
    const parsed = savedFilterInputSchema.parse({ name: "  PhD in Germany  ", query: filter });
    expect(parsed.name).toBe("PhD in Germany");
    expect(parsed.query.levels).toEqual(["pg"]);
  });

  it("refuses a blank name, a name over 80 characters and an extra key", () => {
    expect(savedFilterInputSchema.safeParse({ name: "   ", query: filter }).success).toBe(false);
    expect(savedFilterInputSchema.safeParse({ name: "x".repeat(81), query: filter }).success).toBe(
      false,
    );
    expect(savedFilterInputSchema.safeParse({ name: "Fine", query: filter, page: 2 }).success).toBe(
      false,
    );
  });

  it("refuses a query that is not the shared filter contract", () => {
    expect(
      savedFilterInputSchema.safeParse({ name: "Fine", query: { levels: ["bogus"] } }).success,
    ).toBe(false);
    expect(
      savedFilterInputSchema.safeParse({ name: "Fine", query: { sort: "bogus" } }).success,
    ).toBe(false);
  });

  it("keeps the row camelCase and lets an unreadable query be null", () => {
    const row = savedFilterSchema.parse({
      id,
      name: "Everything",
      query: DEFAULT_FILTER,
      alertsEnabled: false,
      createdAt: "2026-12-13T09:00:00.000Z",
      updatedAt: "2026-12-13T09:00:00.000Z",
    });
    expect(row.alertsEnabled).toBe(false);
    expect(savedFilterSchema.parse({ ...row, query: null }).query).toBeNull();
    expect(savedFilterSchema.safeParse({ ...row, alertsEnabled: "yes" }).success).toBe(false);
  });

  it("patches alerts with an id and a real boolean", () => {
    expect(savedFilterAlertsPatchSchema.parse({ id, alertsEnabled: true })).toEqual({
      id,
      alertsEnabled: true,
    });
    expect(savedFilterAlertsPatchSchema.safeParse({ id, alertsEnabled: 1 }).success).toBe(false);
    expect(
      savedFilterAlertsPatchSchema.safeParse({ id: "nope", alertsEnabled: true }).success,
    ).toBe(false);
  });
});

describe("digest contract", () => {
  const payload = {
    filterName: "PhD in Germany",
    periodStart: "2026-12-06",
    periodEnd: "2026-12-13",
    items: [
      {
        slug: "example-award",
        title: "Example Award",
        providerName: "Example Foundation",
        deadline: "2027-01-15",
      },
    ],
    total: 1,
  };

  it("carries the period, the items and the true total", () => {
    const parsed = digestPayloadSchema.parse(payload);
    expect(parsed.items[0]?.deadline).toBe("2027-01-15");
    expect(digestItemSchema.parse({ ...payload.items[0], deadline: null }).deadline).toBeNull();
    expect(digestPayloadSchema.safeParse({ ...payload, total: -1 }).success).toBe(false);
    expect(digestPayloadSchema.safeParse({ ...payload, periodEnd: "2026-02-30" }).success).toBe(
      false,
    );
  });

  it("describes the last digest even when its payload counted nothing", () => {
    const summary = digestSummarySchema.parse({
      periodEnd: "2026-12-13",
      sentAt: "2026-12-13T09:00:00.000Z",
      total: null,
    });
    expect(summary.total).toBeNull();
  });
});
