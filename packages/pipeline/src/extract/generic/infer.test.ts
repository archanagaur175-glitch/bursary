import { describe, expect, it } from "vitest";

import { inferAwardType, inferRecurrence } from "./infer.js";

describe("generic award type inference", () => {
  it("infers a full ride from tuition and stipend wording", () => {
    expect(
      inferAwardType("Graduate Award", "The award covers full tuition and a monthly stipend."),
    ).toBe("full_ride");
  });

  it("infers fellowship, tuition-only, stipend and a neutral grant default", () => {
    expect(inferAwardType("Research Fellowship", "A grant for doctoral research.")).toBe(
      "fellowship",
    );
    expect(inferAwardType("Tuition Award", "Covers full tuition fees.")).toBe("tuition_only");
    expect(inferAwardType("Stipend Award", "Provides a monthly allowance and stipend.")).toBe(
      "stipend",
    );
    expect(inferAwardType("General Scholarship", "A one-off award for study.")).toBe("grant");
  });
});

describe("generic recurrence inference", () => {
  it("reads one-time wording before annual so non-renewable is one-time", () => {
    expect(inferRecurrence("This award is non-renewable.")).toBe("one_time");
    expect(inferRecurrence("A one-time award for new students.")).toBe("one_time");
  });

  it("reads annual, biannual and rolling wording", () => {
    expect(inferRecurrence("The scholarship is awarded annually.")).toBe("annual");
    expect(inferRecurrence("The award is renewable for up to three years.")).toBe("annual");
    expect(inferRecurrence("Awards are granted each semester.")).toBe("biannual");
    expect(inferRecurrence("Applications are accepted on a rolling basis.")).toBe("rolling");
    expect(inferRecurrence("An award for study in any field.")).toBe("unknown");
  });
});
