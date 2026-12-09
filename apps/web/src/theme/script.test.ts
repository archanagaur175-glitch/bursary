import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { applyTheme, isTheme, nextTheme, THEME_COOKIE, THEME_SCRIPT, type ThemeTarget } from "./script";

interface BootstrapOptions {
  readonly cookie?: string;
  readonly prefersDark?: boolean | null;
}

interface BootstrapResult {
  readonly theme: string | null;
  readonly colorScheme: string;
  readonly target: ThemeTarget;
}

/** Executes the shipped script exactly as the browser would, with stubs. */
function runBootstrap({ cookie = "", prefersDark = null }: BootstrapOptions = {}): BootstrapResult {
  const attributes: Record<string, string> = {};
  const style = { colorScheme: "" };
  const target: ThemeTarget = {
    documentElement: {
      setAttribute(name: string, value: string) {
        attributes[name] = value;
      },
      style,
    },
    cookie,
  };
  const window = {
    matchMedia: prefersDark === null ? undefined : () => ({ matches: prefersDark }),
  };

  new Function("window", "document", THEME_SCRIPT)(window, target);

  return { theme: attributes["data-theme"] ?? null, colorScheme: style.colorScheme, target };
}

describe("the theme bootstrap", () => {
  it("applies a stored dark choice before the body is parsed", () => {
    const { theme, colorScheme } = runBootstrap({ cookie: `${THEME_COOKIE}=dark` });
    expect(theme).toBe("dark");
    expect(colorScheme).toBe("dark");
  });

  it("keeps a stored light choice even when the OS prefers dark", () => {
    const { theme } = runBootstrap({ cookie: `${THEME_COOKIE}=light`, prefersDark: true });
    expect(theme).toBe("light");
  });

  it("follows the OS when no choice is stored", () => {
    expect(runBootstrap({ prefersDark: true }).theme).toBe("dark");
    expect(runBootstrap({ prefersDark: false }).theme).toBe("light");
  });

  it("ignores a junk value and follows the OS", () => {
    const { theme } = runBootstrap({ cookie: `${THEME_COOKIE}=blue`, prefersDark: false });
    expect(theme).toBe("light");
  });

  it("falls back to light when matchMedia is absent instead of throwing", () => {
    expect(runBootstrap().theme).toBe("light");
  });

  it("reads the cookie among other cookies", () => {
    const { theme } = runBootstrap({ cookie: `session=abc; ${THEME_COOKIE}=dark; other=1` });
    expect(theme).toBe("dark");
  });
});

describe("the cookie mirror", () => {
  it("writes the choice where the bootstrap looks for it", () => {
    const { target } = runBootstrap();
    applyTheme("dark", target);
    expect(target.cookie).toBe(`${THEME_COOKIE}=dark; path=/; max-age=31536000; samesite=lax`);
  });

  it("accepts only the two themes", () => {
    expect(isTheme("dark")).toBe(true);
    expect(isTheme("light")).toBe(true);
    expect(isTheme("system")).toBe(false);
    expect(isTheme(null)).toBe(false);
  });

  it("flips to the other theme and back", () => {
    expect(nextTheme("light")).toBe("dark");
    expect(nextTheme("dark")).toBe("light");
  });

  it("is written by the toggle that the bootstrap will read", () => {
    const { target } = runBootstrap();
    applyTheme("dark", target);
    const reread = runBootstrap({ cookie: target.cookie });
    expect(reread.theme).toBe("dark");
  });
});

describe("the document", () => {
  it("inlines the bootstrap in the root layout", () => {
    const layout = readFileSync(new URL("../../app/layout.tsx", import.meta.url), "utf8");
    expect(layout).toContain("THEME_SCRIPT");
    expect(layout).toContain("dangerouslySetInnerHTML");
  });
});
