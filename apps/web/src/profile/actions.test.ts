import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  saveProfile: vi.fn(),
}));

vi.mock("../auth/session", () => ({ getSession: mocks.getSession }));

vi.mock("../db/server", () => ({ serverDatabase: () => ({ kind: "fake-db" }) }));

vi.mock("./query", () => ({ saveProfile: mocks.saveProfile }));

import { saveProfileAction } from "./actions";

const session = { user: { id: "user_0123456789", email: "applicant@example.org" } };

beforeEach(() => {
  mocks.getSession.mockReset();
  mocks.saveProfile.mockReset();
});

describe("the profile server action", () => {
  it("refuses to write without a session", async () => {
    mocks.getSession.mockResolvedValue(null);

    const result = await saveProfileAction({ gpa: 3.5, gpaScale: 4 });

    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ message: expect.stringMatching(/session has ended/i) });
    expect(mocks.saveProfile).not.toHaveBeenCalled();
  });

  it("re-parses the payload instead of trusting the browser", async () => {
    mocks.getSession.mockResolvedValue(session);

    const result = await saveProfileAction({ age: 200 });

    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ message: expect.stringMatching(/need fixing/i) });
    expect(mocks.saveProfile).not.toHaveBeenCalled();
  });

  it("writes the parsed answers for the signed-in user", async () => {
    mocks.getSession.mockResolvedValue(session);
    mocks.saveProfile.mockResolvedValue({});

    const result = await saveProfileAction({ gpa: 3.55, gpaScale: 4, studyCountries: ["DE"] });

    expect(result).toEqual({ ok: true });
    expect(mocks.saveProfile).toHaveBeenCalledWith(
      { kind: "fake-db" },
      "user_0123456789",
      expect.objectContaining({ gpa: 3.55, gpaScale: 4, studyCountries: ["DE"], disciplines: [] }),
    );
  });

  it("says the save failed without leaking a driver message", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getSession.mockResolvedValue(session);
    mocks.saveProfile.mockRejectedValue(new Error("connection string leaked here"));

    const result = await saveProfileAction({});

    expect(result.ok).toBe(false);
    expect(result).toMatchObject({ message: expect.stringMatching(/try again/i) });
    expect(JSON.stringify(result)).not.toContain("connection string");
    expect(quiet).toHaveBeenCalledWith("profile save failed:", "Error");
    quiet.mockRestore();
  });
});
