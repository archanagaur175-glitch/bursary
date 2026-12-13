import { describe, expect, it } from "vitest";

import { buildCalendar, escapeText, foldLine, type CalendarEntry } from "./ics";

const now = new Date("2026-12-13T09:15:00.000Z");

function calendar(entries: readonly CalendarEntry[]): string {
  return buildCalendar({ entries, now, origin: "http://localhost:3000" });
}

describe("calendar export", () => {
  it("writes one all-day event with the stated deadline and a stable stamp", () => {
    const text = calendar([
      {
        id: "app-1",
        title: "Erasmus Mundus Joint Masters",
        deadline: "2027-01-15",
        stageLabel: "Preparing",
        slug: "erasmus-mundus",
      },
    ]);

    expect(text).toContain("BEGIN:VCALENDAR");
    expect(text).toContain("END:VCALENDAR");
    expect(text).toContain("UID:app-1@bursary");
    expect(text).toContain("DTSTAMP:20261213T091500Z");
    expect(text).toContain("DTSTART;VALUE=DATE:20270115");
    // DTEND is exclusive, so it names the following day.
    expect(text).toContain("DTEND;VALUE=DATE:20270116");
    expect(text).toContain("SUMMARY:Apply: Erasmus Mundus Joint Masters");
    expect(text).toContain("http://localhost:3000/s/erasmus-mundus");
    expect(text.endsWith("\r\n")).toBe(true);
  });

  it("skips an application with no deadline rather than inventing a date", () => {
    const text = calendar([
      {
        id: "app-2",
        title: "Silent award",
        deadline: "",
        stageLabel: "Saved",
        slug: "silent-award",
      },
      {
        id: "app-3",
        title: "Impossible date",
        deadline: "2026-02-30",
        stageLabel: "Saved",
        slug: "impossible",
      },
    ]);

    expect(text).not.toContain("BEGIN:VEVENT");
    expect(text).not.toContain("Silent award");
    expect(text).toContain("END:VCALENDAR");
  });

  it("carries the saved deadline across a month and a year boundary", () => {
    const text = calendar([
      {
        id: "app-4",
        title: "New year",
        deadline: "2026-12-31",
        stageLabel: "Saved",
        slug: "new-year",
      },
    ]);

    expect(text).toContain("DTSTART;VALUE=DATE:20261231");
    expect(text).toContain("DTEND;VALUE=DATE:20270101");
  });

  it("turns each scheduled reminder into a display alarm at its instant", () => {
    const text = calendar([
      {
        id: "app-5",
        title: "Alarmed award",
        deadline: "2027-01-15",
        stageLabel: "Saved",
        slug: "alarmed",
        reminders: [{ id: "rem-1", sendAt: "2027-01-08T09:00:00.000Z" }],
      },
    ]);

    expect(text).toContain("BEGIN:VALARM");
    expect(text).toContain("ACTION:DISPLAY");
    expect(text).toContain("TRIGGER;VALUE=DATE-TIME:20270108T090000Z");
    expect(text).toContain("DESCRIPTION:Reminder: Alarmed award");
    expect(text).toContain("END:VALARM");
  });

  it("drops an alarm whose stored instant is not a real time", () => {
    const text = calendar([
      {
        id: "app-6",
        title: "Broken alarm",
        deadline: "2027-01-15",
        stageLabel: "Saved",
        slug: "broken",
        reminders: [{ id: "rem-2", sendAt: "not-a-time" }],
      },
    ]);

    expect(text).toContain("BEGIN:VEVENT");
    expect(text).not.toContain("BEGIN:VALARM");
  });

  it("joins every content line with CRLF and never a bare newline", () => {
    const text = calendar([
      {
        id: "app-7",
        title: "Line endings",
        deadline: "2027-01-15",
        stageLabel: "Saved",
        slug: "line-endings",
      },
    ]);

    expect(text.includes("\n")).toBe(true);
    expect(/(^|[^\r])\n/.test(text)).toBe(false);
  });
});

describe("iCalendar escaping and folding", () => {
  it("escapes separators, backslashes and line breaks", () => {
    expect(escapeText("Fees, travel; rules\\apply")).toBe("Fees\\, travel\\; rules\\\\apply");
    expect(escapeText("one\ntwo\r\nthree")).toBe("one\\ntwo\\nthree");
  });

  it("leaves a short line alone and folds a long one at 75 octets", () => {
    expect(foldLine("SUMMARY:Short")).toBe("SUMMARY:Short");

    const folded = foldLine(`DESCRIPTION:${"\u00e9".repeat(100)}`);
    const lines = folded.split("\r\n");

    expect(lines.length).toBeGreaterThan(1);
    expect(lines[0]?.startsWith("DESCRIPTION:")).toBe(true);
    for (const line of lines) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    for (const line of lines.slice(1)) {
      expect(line.startsWith(" ")).toBe(true);
    }
    // Folding must not corrupt a multi-byte character.
    expect(folded.replace(/\r\n /g, "")).toBe(`DESCRIPTION:${"\u00e9".repeat(100)}`);
  });

  it("folds an escaped property without splitting a character", () => {
    const text = calendar([
      {
        id: "app-8",
        title: "Award ".repeat(30),
        deadline: "2027-01-15",
        stageLabel: "Saved",
        slug: "long-title",
      },
    ]);

    for (const line of text.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(text).toContain("SUMMARY:Apply: Award");
  });
});
