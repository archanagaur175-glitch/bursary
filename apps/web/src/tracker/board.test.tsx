import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it } from "vitest";

import type { TrackerEntry } from "@bursary/schema";

import { Board } from "./board";
import { TrackerList } from "./list";

function entry(overrides: Partial<TrackerEntry>): TrackerEntry {
  return {
    id: "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
    scholarshipId: "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
    scholarshipSlug: "example-award",
    scholarshipTitle: "Example Global Award",
    stage: "saved",
    priority: 0,
    deadline: "2026-12-17",
    createdAt: "2026-12-13T09:00:00.000Z",
    updatedAt: "2026-12-13T09:00:00.000Z",
    tasks: [],
    notes: [],
    reminders: [],
    ...overrides,
  };
}

const task = {
  id: "11111111-2222-4333-8444-555555555555",
  applicationId: "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  label: "Ask a referee",
  done: true,
  dueAt: null,
  position: 0,
  createdAt: "2026-12-13T09:00:00.000Z",
};

const openTask = {
  ...task,
  id: "99999999-8888-4777-8666-555555555555",
  label: "Draft statement",
  done: false,
  position: 1,
};

const note = {
  id: "22222222-3333-4444-8555-666666666666",
  applicationId: "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  body: "Reference number 42.",
  createdAt: "2026-12-13T09:00:00.000Z",
  updatedAt: "2026-12-13T09:00:00.000Z",
};

const reminder = {
  id: "33333333-4444-4555-8666-777777777777",
  applicationId: "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  channel: "email" as const,
  status: "scheduled" as const,
  sendAt: "2026-12-10T09:00:00.000Z",
  sentAt: null,
  createdAt: "2026-12-13T09:00:00.000Z",
};

const saved = entry({ tasks: [task, openTask], notes: [note], reminders: [reminder] });
const interview = entry({
  id: "44444444-5555-4666-8777-888888888888",
  scholarshipId: "55555555-6666-4777-8888-999999999999",
  scholarshipSlug: "second-award",
  scholarshipTitle: "Second Award",
  stage: "interview",
  deadline: null,
});

const board = () => renderToStaticMarkup(<Board entries={[saved, interview]} today="2026-12-10" />);

describe("the tracker board", () => {
  it("shows every stage as a column, in pipeline order", () => {
    const html = board();
    const headings = [
      "Saved",
      "Preparing",
      "Submitted",
      "Interview",
      "Offer",
      "Rejected",
      "Withdrawn",
    ];

    let previous = -1;
    for (const heading of headings) {
      const at = html.indexOf(`>${heading}<`);
      expect(at).toBeGreaterThan(previous);
      previous = at;
    }
    expect(html.match(/>Nothing here\.</g)).toHaveLength(5);
  });

  it("puts each card under its own stage with honest progress", () => {
    const html = board();

    expect(html).toContain("Example Global Award");
    expect(html).toContain("Second Award");
    expect(html).toContain("Checklist 1 of 2 done · 1 reminder");
    expect(html).toContain("Second Award");
    expect(html).toContain("Deadline not stated");
    expect(html).toContain("Closes in 7 days");
  });

  it("explains the keyboard move and offers it on every card", () => {
    const html = board();

    expect(html).toContain('id="tracker-move-hint"');
    expect(html).toContain("Use the left and right arrow keys to choose a column");
    expect(html.match(/>Move</g)).toHaveLength(2);
  });

  it("keeps the checklist, notes and reminders behind a disclosure", () => {
    const html = board();

    expect(html).toContain("Checklist, notes and reminders");
    expect(html).toContain("Ask a referee");
    expect(html).toContain("Reference number 42.");
    expect(html).toContain("10 Dec 2026, 09:00 UTC");
    expect(html).toContain("Add reminder");
  });
});

describe("the tracker list", () => {
  it("reads the same rows as a table, in stage order", () => {
    const html = renderToStaticMarkup(
      <TrackerList entries={[saved, interview]} today="2026-12-10" />,
    );

    expect(html).toContain("<caption");
    expect(html.indexOf("Example Global Award")).toBeLessThan(html.indexOf("Second Award"));
    expect(html).toContain("Interview");
    expect(html).toContain("Closes in 7 days");
    expect(html).toContain("Not stated");
    expect(html).toContain("1 of 2");
  });
});
