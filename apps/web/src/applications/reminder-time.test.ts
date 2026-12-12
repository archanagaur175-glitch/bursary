import { describe, expect, it } from "vitest";

import { reminderLeadLabel, reminderSendAt } from "./reminder-time";

describe("reminder timing", () => {
  it("fires at 09:00 UTC the requested number of days before the deadline", () => {
    expect(reminderSendAt("2026-12-17", 7)).toBe("2026-12-10T09:00:00.000Z");
    expect(reminderSendAt("2026-12-17", 3)).toBe("2026-12-14T09:00:00.000Z");
    expect(reminderSendAt("2026-12-17", 1)).toBe("2026-12-16T09:00:00.000Z");
  });

  it("crosses a month and a year without arithmetic drift", () => {
    expect(reminderSendAt("2027-01-03", 7)).toBe("2026-12-27T09:00:00.000Z");
    expect(reminderSendAt("2028-03-01", 1)).toBe("2028-02-29T09:00:00.000Z");
  });

  it("refuses a silent deadline instead of inventing one", () => {
    expect(reminderSendAt(null, 7)).toBeNull();
  });

  it("refuses an impossible date, a zero lead and a fractional one", () => {
    expect(reminderSendAt("2026-02-30", 7)).toBeNull();
    expect(reminderSendAt("17/12/2026", 7)).toBeNull();
    expect(reminderSendAt("2026-12-17", 0)).toBeNull();
    expect(reminderSendAt("2026-12-17", -3)).toBeNull();
    expect(reminderSendAt("2026-12-17", 1.5)).toBeNull();
  });

  it("names the lead time in days, singular for one", () => {
    expect(reminderLeadLabel(7)).toBe("7 days before");
    expect(reminderLeadLabel(1)).toBe("1 day before");
  });
});
