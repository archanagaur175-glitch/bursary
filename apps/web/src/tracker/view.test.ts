import { describe, expect, it } from "vitest";

import { parseView, viewHref } from "./view";

describe("tracker view state", () => {
  it("opens the board unless the link asks for the list", () => {
    expect(parseView(undefined)).toBe("board");
    expect(parseView("")).toBe("board");
    expect(parseView("list")).toBe("list");
  });

  it("falls back to the board for an unknown or repeated value", () => {
    expect(parseView("calendar")).toBe("board");
    expect(parseView(["list", "board"])).toBe("board");
  });

  it("keeps one canonical link per view", () => {
    expect(viewHref("board")).toBe("/tracker");
    expect(viewHref("list")).toBe("/tracker?view=list");
  });
});
