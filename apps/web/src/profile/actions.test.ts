import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const execute = vi.fn();
  return {
    getSession: vi.fn(),
    saveProfile: vi.fn(),
    execute,
    fakeDb: { kind: "fake-db", execute },
  };
});

vi.mock("../auth/session", () => ({ getSession: mocks.getSession }));

vi.mock("../db/server", () => ({ serverDatabase: () => mocks.fakeDb }));

vi.mock("./query", () => ({ saveProfile: mocks.saveProfile }));

import { saveProfileAction } from "./actions";

const session = { user: { id: "user_0123456789", email: "applicant@example.org" } };

beforeEach(() => {
  mocks.getSession.mockReset();
  mocks.saveProfile.mockReset();
  mocks.execute.mockReset();
  mocks.execute.mockResolvedValue([{ count: 1, reset_at: new Date(Date.now() + 60_000) }]);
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

    const result = await saveProfileAction({
      gpa: 3.55,
      gpaScale: 4,
      studyCountries: ["DE"],
      institutions: ["University of Edinburgh"],
      studyLanguages: ["en"],
    });

    expect(result).toEqual({ ok: true });
    expect(mocks.saveProfile).toHaveBeenCalledWith(
      mocks.fakeDb,
      "user_0123456789",
      expect.objectContaining({
        gpa: 3.55,
        gpaScale: 4,
        studyCountries: ["DE"],
        disciplines: [],
        institutions: ["University of Edinburgh"],
        studyLanguages: ["en"],
      }),
    );
  });

  it("refuses a caller over the action budget before touching the profile", async () => {
    mocks.getSession.mockResolvedValue(session);
    mocks.execute.mockResolvedValue([{ count: 61, reset_at: new Date(Date.now() + 30_000) }]);

    const result = await saveProfileAction({ gpa: 3.5 });

    expect(result).toMatchObject({
      ok: false,
      message: expect.stringMatching(/too many changes/i),
    });
    expect(mocks.saveProfile).not.toHaveBeenCalled();
  });

  it("says the save failed when the budget store cannot be reached", async () => {
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getSession.mockResolvedValue(session);
    mocks.execute.mockRejectedValue(new Error("connection string leaked here"));

    const result = await saveProfileAction({});

    expect(result).toMatchObject({ ok: false, message: expect.stringMatching(/try again/i) });
    expect(JSON.stringify(result)).not.toContain("connection string");
    expect(quiet).toHaveBeenCalledWith("rate limit check failed:", "Error");
    expect(mocks.saveProfile).not.toHaveBeenCalled();
    quiet.mockRestore();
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
