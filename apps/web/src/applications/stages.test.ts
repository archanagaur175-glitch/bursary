import { describe, expect, it } from "vitest";

import { APPLICATION_STAGES } from "@bursary/schema";

import { APPLICATION_STAGE_LABELS } from "./stages";

describe("application stage labels", () => {
  it("names every stored stage exactly once, in pipeline order", () => {
    expect(Object.keys(APPLICATION_STAGE_LABELS)).toEqual([...APPLICATION_STAGES]);
  });

  it("uses words rather than the stored keys", () => {
    expect(APPLICATION_STAGE_LABELS.saved).toBe("Saved");
    expect(APPLICATION_STAGE_LABELS.preparing).toBe("Preparing");
    for (const stage of APPLICATION_STAGES) {
      expect(APPLICATION_STAGE_LABELS[stage]).not.toBe("");
    }
  });
});
