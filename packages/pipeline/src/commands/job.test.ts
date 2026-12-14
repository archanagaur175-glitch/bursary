import { describe, expect, it } from "vitest";

import { JOB_USAGE, parseJobArgs } from "./job.js";

describe("job command arguments", () => {
  it("defaults to today and a human report", () => {
    expect(parseJobArgs([])).toEqual({ today: null, json: false });
  });

  it("accepts --today and --json in either form", () => {
    expect(parseJobArgs(["--today", "2027-06-30", "--json"])).toEqual({
      today: "2027-06-30",
      json: true,
    });
    expect(parseJobArgs(["--today=2027-06-30"])).toEqual({
      today: "2027-06-30",
      json: false,
    });
  });

  it("refuses a missing value and unknown options", () => {
    expect(() => parseJobArgs(["--today"])).toThrow("Missing value for --today");
    expect(() => parseJobArgs(["--bogus"])).toThrow("Unknown option: --bogus");
    expect(JOB_USAGE).toContain("bursary-pipeline job");
  });
});
