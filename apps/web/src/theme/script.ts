/**
 * The theme bootstrap and its cookie mirror.
 *
 * The preference has to be on `<html>` before the first paint, so the script
 * below is inlined into the document and runs synchronously ahead of the body.
 * A cookie — not `localStorage` — is the store because it can be sent to the
 * server later and is readable at parse time without an async call.
 */
export const THEME_COOKIE = "bursary-theme";
export const THEME_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export type Theme = "light" | "dark";

export function isTheme(value: string | null | undefined): value is Theme {
  return value === "light" || value === "dark";
}

export function nextTheme(theme: Theme): Theme {
  return theme === "dark" ? "light" : "dark";
}

/**
 * Runs before the body is parsed: cookie first, then the OS setting. It is
 * wrapped in `try` so a locked-down browser still shows the light default
 * instead of a blank page.
 */
export const THEME_SCRIPT = [
  "(function(){try{",
  `var m=document.cookie.match(/(?:^|;\\s*)${THEME_COOKIE}=(light|dark)/);`,
  'var d=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;',
  'var t=m?m[1]:(d?"dark":"light");',
  'var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t;',
  "}catch(e){}})();",
].join("");

/** The shape the writers need; `document` satisfies it structurally. */
export interface ThemeTarget {
  documentElement: {
    setAttribute(name: string, value: string): void;
    style: { colorScheme: string };
  };
  cookie: string;
}

/**
 * Applies an explicit choice and mirrors it to the cookie. P2-T05's toggle is
 * the caller; keeping the write here means one place knows the cookie flags.
 */
export function applyTheme(theme: Theme, target: ThemeTarget): void {
  target.documentElement.setAttribute("data-theme", theme);
  target.documentElement.style.colorScheme = theme;
  target.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${THEME_MAX_AGE_SECONDS}; samesite=lax`;
}
