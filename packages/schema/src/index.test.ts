import { describe, expect, it } from "vitest";
import { z } from "zod";

import "./index.js";

describe("the schema package", () => {
  it("keeps Zod out of eval so a strict CSP logs no violation", () => {
    expect(z.config().jitless).toBe(true);
  });
});
