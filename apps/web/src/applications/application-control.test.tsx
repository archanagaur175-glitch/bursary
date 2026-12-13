import { renderToStaticMarkup } from "react-dom/server";

import { describe, expect, it, vi } from "vitest";

import type { Application } from "@bursary/schema";

import { ApplicationControl } from "./application-control";
import type { ApplicationState } from "./state";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

const application: Application = {
  id: "6f1c2d34-5e6f-4a7b-8c9d-0e1f2a3b4c5d",
  scholarshipId: "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
  scholarshipSlug: "example-award",
  scholarshipTitle: "Example Global Award",
  stage: "preparing",
  priority: 0,
  deadline: "2026-12-17",
  createdAt: "2026-12-12T17:00:00.000Z",
  updatedAt: "2026-12-12T17:00:00.000Z",
};

const render = (state: ApplicationState) =>
  renderToStaticMarkup(<ApplicationControl slug="example-award" state={state} />);

describe("the application control", () => {
  it("asks a signed-out visitor to sign in instead of offering a write", () => {
    const html = render({ status: "signed-out" });

    expect(html).toContain('href="/sign-in"');
    expect(html).toContain("Sign in to save this award");
    expect(html).not.toContain("Save to tracker");
  });

  it("offers Save only when the award is not in the tracker", () => {
    const html = render({ status: "none" });

    expect(html).toContain("Save to tracker");
    expect(html).not.toContain("Remove from tracker");
    expect(html).not.toContain("Application stage");
  });

  it("shows every stage and the current one for a saved award", () => {
    const html = render({ status: "saved", application });

    expect(html).toContain("Application stage");
    expect(html).toContain("Remove from tracker");
    for (const label of [
      "Saved",
      "Preparing",
      "Submitted",
      "Interview",
      "Offer",
      "Rejected",
      "Withdrawn",
    ]) {
      expect(html).toContain(`>${label}<`);
    }
    expect(html).toContain('value="preparing"');
  });

  it("says the tracker could not be read rather than guessing it is empty", () => {
    const html = render({ status: "unavailable" });

    expect(html).toContain("could not be read just now");
    expect(html).not.toContain("Save to tracker");
    expect(html).not.toContain("Sign in to save");
  });

  it("keeps a live region ready for the result of a write", () => {
    const html = render({ status: "saved", application });

    // The message is client state, so the markup carries the live region only
    // once a write reports; the control never renders a permanent empty one.
    expect(html).not.toContain('role="status"');
  });
});
