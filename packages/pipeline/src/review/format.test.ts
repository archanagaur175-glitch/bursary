import { describe, expect, it } from "vitest";

import { formatResolvedReview, formatReviewList } from "./format.js";
import type { ReviewRow } from "./queue.js";

const row: ReviewRow = {
  id: "11111111-2222-4333-8444-555555555555",
  reason: "duplicate",
  status: "pending",
  scholarshipSlug: "global-award",
  scholarshipTitle: "Global Award",
  sourceId: null,
  notes: "Looks like global-award",
  payload: { similarity: 0.61 },
  resolvedBy: null,
  resolvedAt: null,
  createdAt: new Date("2026-12-13T09:00:00.000Z"),
};

describe("review output", () => {
  it("says plainly when nothing is waiting", () => {
    expect(formatReviewList([], "pending")).toBe("No pending review items.");
    expect(formatReviewList([], "all")).toBe("The review queue is empty.");
  });

  it("names the row, its award and its payload", () => {
    const text = formatReviewList([row], "pending");

    expect(text).toContain("Review queue — pending (1)");
    expect(text).toContain("duplicate · pending · 2026-12-13");
    expect(text).toContain(`id: ${row.id}`);
    expect(text).toContain("award: Global Award (global-award)");
    expect(text).toContain("notes: Looks like global-award");
    expect(text).toContain('payload: {"similarity":0.61}');
  });

  it("states an award that no longer exists instead of leaving a blank", () => {
    const text = formatReviewList([{ ...row, scholarshipSlug: null, scholarshipTitle: null }], "all");

    expect(text).toContain("award: none");
  });

  it("records who resolved a row and when", () => {
    const text = formatReviewList(
      [
        {
          ...row,
          status: "rejected",
          resolvedBy: "archana",
          resolvedAt: new Date("2026-12-14T10:00:00.000Z"),
        },
      ],
      "all",
    );

    expect(text).toContain("resolved by: archana at 2026-12-14");
  });

  it("does not claim a decision changed the catalogue", () => {
    const text = formatResolvedReview({ ...row, status: "approved" }, "approve");

    expect(text).toContain("Approved review item");
    expect(text).toContain("now reads approved");
    expect(text).toContain("no catalogue row was changed");
  });

  it("says when approving a queued candidate published it", () => {
    const text = formatResolvedReview(
      {
        ...row,
        status: "approved",
        scholarshipSlug: "queued-award",
        payload: { candidate_url: "https://example.org/award", candidate: { record: {} } },
      },
      "approve",
    );

    expect(text).toContain("now reads approved");
    expect(text).toContain("published to the catalogue as queued-award");
    expect(text).not.toContain("no catalogue row was changed");
  });

  it("does not claim publication when a queued candidate was rejected", () => {
    const text = formatResolvedReview(
      { ...row, status: "rejected", payload: { candidate: { record: {} } } },
      "reject",
    );

    expect(text).toContain("no catalogue row was changed");
  });

  it("truncates a long payload rather than flooding the terminal", () => {
    const text = formatReviewList([{ ...row, payload: { notes: "x".repeat(300) } }], "pending");

    expect(text).toContain("...");
    expect(text).not.toContain("x".repeat(300));
  });
});
