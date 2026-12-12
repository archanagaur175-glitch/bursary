import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SignInForm } from "./sign-in-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("./client", () => ({
  authClient: {
    signUp: { email: vi.fn() },
    signIn: { email: vi.fn() },
  },
}));

describe("the sign-in surface", () => {
  it("opens on account creation and explains the email", () => {
    const html = renderToStaticMarkup(<SignInForm />);

    expect(html).toContain('aria-label="Account action"');
    expect(html).toContain("Create account");
    expect(html).toContain('id="name"');
    expect(html).toContain('id="email"');
    expect(html).toContain('id="password"');
    expect(html).toContain('autoComplete="new-password"');
    expect(html).toContain("At least 8 characters.");
    expect(html).toContain("deadline alerts");
  });

  it("marks the current direction without promising a second form", () => {
    const html = renderToStaticMarkup(<SignInForm />);

    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).not.toContain('role="tablist"');
  });
});
