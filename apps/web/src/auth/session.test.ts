import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSessionMock } = vi.hoisted(() => ({ getSessionMock: vi.fn() }));

vi.mock("./server", () => ({
  getAuth: () => ({ api: { getSession: getSessionMock } }),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ cookie: "better-auth.session_token=abc" }),
}));

import { getSession, requireUser, UnauthenticatedError } from "./session";

const user = {
  id: "user_0123456789",
  name: "Ada",
  email: "ada@example.org",
  emailVerified: false,
  image: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

beforeEach(() => {
  getSessionMock.mockReset();
});

describe("the session reader", () => {
  it("passes the incoming headers to Better Auth", async () => {
    getSessionMock.mockResolvedValue({ user, session: { id: "s1" } });

    const session = await getSession();

    expect(session?.user.id).toBe(user.id);
    expect(getSessionMock).toHaveBeenCalledTimes(1);
    const call = getSessionMock.mock.calls[0]?.[0] as { headers: Headers };
    expect(call.headers.get("cookie")).toContain("session_token");
  });

  it("returns null when nobody is signed in", async () => {
    getSessionMock.mockResolvedValue(null);
    expect(await getSession()).toBeNull();
  });
});

describe("requireUser", () => {
  it("returns the user for a real session", async () => {
    getSessionMock.mockResolvedValue({ user, session: { id: "s1" } });
    await expect(requireUser()).resolves.toMatchObject({ id: user.id });
  });

  it("throws a 401 rather than inventing a redirect", async () => {
    getSessionMock.mockResolvedValue(null);

    const error = await requireUser().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(UnauthenticatedError);
    expect((error as UnauthenticatedError).statusCode).toBe(401);
  });
});
