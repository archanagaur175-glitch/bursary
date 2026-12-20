import { describe, expect, it } from "vitest";

import { JOB_USAGE, parseJobArgs, parseShard } from "./job.js";

describe("job command arguments", () => {
  it("defaults to today, every approved source and a human report", () => {
    expect(parseJobArgs([])).toEqual({
      today: null,
      json: false,
      sources: [],
      shard: null,
      maxPages: null,
      maxDepth: null,
    });
  });

  it("accepts --today and --json in either form", () => {
    expect(parseJobArgs(["--today", "2027-06-30", "--json"])).toMatchObject({
      today: "2027-06-30",
      json: true,
    });
    expect(parseJobArgs(["--today=2027-06-30"])).toMatchObject({
      today: "2027-06-30",
      json: false,
    });
  });

  it("reads repeatable sources, shards and crawl limits", () => {
    expect(
      parseJobArgs([
        "--source",
        "alpha-source",
        "--source=beta-source",
        "--source",
        "alpha-source",
        "--shard",
        "2/4",
        "--max-pages=500",
        "--max-depth",
        "3",
      ]),
    ).toEqual({
      today: null,
      json: false,
      sources: ["alpha-source", "beta-source"],
      shard: { index: 2, count: 4 },
      maxPages: 500,
      maxDepth: 3,
    });
  });

  it("refuses missing values, unknown options and bad ranges", () => {
    expect(() => parseJobArgs(["--today"])).toThrow("Missing value for --today");
    expect(() => parseJobArgs(["--source"])).toThrow("Missing value for --source");
    expect(() => parseJobArgs(["--source", "Bad Slug"])).toThrow("Invalid --source value");
    expect(() => parseJobArgs(["--bogus"])).toThrow("Unknown option: --bogus");
    expect(() => parseJobArgs(["--shard", "0/3"])).toThrow("Invalid --shard index");
    expect(() => parseJobArgs(["--shard", "4/3"])).toThrow("index exceeds count");
    expect(() => parseJobArgs(["--shard", "1/101"])).toThrow("Invalid --shard count");
    expect(() => parseJobArgs(["--shard", "one"])).toThrow("expected index/count");
    expect(() => parseJobArgs(["--max-pages", "0"])).toThrow("Invalid --max-pages value");
    expect(() => parseJobArgs(["--max-pages", "10001"])).toThrow("Invalid --max-pages value");
    expect(() => parseJobArgs(["--max-depth", "21"])).toThrow("Invalid --max-depth value");
    expect(parseShard("1/1")).toEqual({ index: 1, count: 1 });
  });

  it("documents the crawl options", () => {
    expect(JOB_USAGE).toContain("bursary-pipeline job");
    expect(JOB_USAGE).toContain("--source");
    expect(JOB_USAGE).toContain("--shard");
    expect(JOB_USAGE).toContain("--max-pages");
  });
});
