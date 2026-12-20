import { describe, expect, it } from "vitest";

import { parseReviewArgs, REVIEW_DEFAULT_LIMIT, REVIEW_MAX_LIMIT, REVIEW_USAGE } from "./args.js";

const ID = "11111111-2222-4333-8444-555555555555";

describe("review argument grammar", () => {
  it("lists pending rows by default", () => {
    expect(parseReviewArgs(["list"])).toEqual({
      action: "list",
      status: "pending",
      reason: null,
      limit: REVIEW_DEFAULT_LIMIT,
      json: false,
    });
  });

  it("reads the list filters in both flag shapes", () => {
    expect(parseReviewArgs(["list", "--status", "all", "--reason=duplicate", "--limit=10", "--json"])).toEqual({
      action: "list",
      status: "all",
      reason: "duplicate",
      limit: 10,
      json: true,
    });

    expect(parseReviewArgs(["list", "--status=merged"])).toMatchObject({ status: "merged" });
  });

  it("parses one resolve decision with notes and an actor", () => {
    expect(
      parseReviewArgs([
        "resolve",
        "--id",
        ID,
        "--decision",
        "merge",
        "--notes",
        "  same deadline  ",
        "--actor",
        "  archana  ",
        "--json",
      ]),
    ).toEqual({
      action: "resolve",
      id: ID,
      decision: "merge",
      notes: "same deadline",
      actor: "archana",
      json: true,
    });
  });

  it("treats blank notes as no note and defaults the actor", () => {
    expect(parseReviewArgs(["resolve", "--id", ID, "--decision", "approve", "--notes", "   "])).toMatchObject({
      notes: null,
      actor: "admin",
    });
  });

  it("refuses a missing or unknown subcommand", () => {
    expect(() => parseReviewArgs([])).toThrow(/subcommand/);
    expect(() => parseReviewArgs(["approve"])).toThrow(/subcommand/);
  });

  it("refuses unknown options and a missing value", () => {
    expect(() => parseReviewArgs(["list", "--bogus"])).toThrow(/Unknown option/);
    expect(() => parseReviewArgs(["list", "--status"])).toThrow(/needs a value/);
    expect(() => parseReviewArgs(["resolve", "--id", "--decision", "approve"])).toThrow(/needs a value/);
  });

  it("refuses a status or reason the schema does not know", () => {
    expect(() => parseReviewArgs(["list", "--status", "accepted"])).toThrow(/Unknown review status/);
    expect(() => parseReviewArgs(["list", "--reason", "spam"])).toThrow(/Unknown review reason/);
  });

  it("keeps the limit inside the documented range", () => {
    expect(() => parseReviewArgs(["list", "--limit", "0"])).toThrow(/between 1 and/);
    expect(() => parseReviewArgs(["list", "--limit", String(REVIEW_MAX_LIMIT + 1)])).toThrow(/between 1 and/);
    expect(() => parseReviewArgs(["list", "--limit", "ten"])).toThrow(/whole number/);
  });

  it("requires a UUID id and a known decision to resolve", () => {
    expect(() => parseReviewArgs(["resolve", "--decision", "approve"])).toThrow(/needs --id/);
    expect(() => parseReviewArgs(["resolve", "--id", "not-a-uuid", "--decision", "approve"])).toThrow(/must be a UUID/);
    expect(() => parseReviewArgs(["resolve", "--id", ID])).toThrow(/needs --decision/);
    expect(() => parseReviewArgs(["resolve", "--id", ID, "--decision", "keep"])).toThrow(/Unknown decision/);
  });

  it("documents both subcommands in the usage text", () => {
    expect(REVIEW_USAGE).toContain("review list");
    expect(REVIEW_USAGE).toContain("review resolve");
    expect(REVIEW_USAGE).toContain("publishes it to the catalogue");
    expect(REVIEW_USAGE).toContain("leave the catalogue unchanged");
  });
});
