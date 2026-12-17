#!/usr/bin/env node
/**
 * Points the static landing page at the live app before GitHub Pages uploads it.
 *
 * The public origin is already required as the repository variable
 * `NEXT_PUBLIC_SITE_URL` (the scheduled alerts job reads it too), so the site
 * source keeps a sentinel instead of a guessed or stale Render URL. This script
 * refuses to write an incomplete page; the Pages workflow fails rather than
 * publishing a dead call to action.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const LIVE_APP_PLACEHOLDER = "__LIVE_APP_URL__";

/**
 * @typedef {Record<string, string | undefined>} Env
 */

/**
 * The HTTPS origin the landing page links to, or the reason it cannot be used.
 * @param {Env} env
 * @returns {{ ok: true, origin: string } | { ok: false, problem: string }}
 */
export function liveAppOrigin(env) {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) {
    return { ok: false, problem: "NEXT_PUBLIC_SITE_URL is not set" };
  }

  /** @type {URL} */
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, problem: "NEXT_PUBLIC_SITE_URL is not a valid URL" };
  }

  if (url.protocol !== "https:") {
    return { ok: false, problem: "NEXT_PUBLIC_SITE_URL must be https" };
  }
  if (url.username || url.password) {
    return { ok: false, problem: "NEXT_PUBLIC_SITE_URL must not include credentials" };
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    return {
      ok: false,
      problem: "NEXT_PUBLIC_SITE_URL must be an origin only (no path, query or fragment)",
    };
  }
  if (url.origin !== raw && `${url.origin}/` !== raw) {
    return {
      ok: false,
      problem: "NEXT_PUBLIC_SITE_URL must be an origin only (no path, query or fragment)",
    };
  }

  return { ok: true, origin: url.origin };
}

/**
 * Replaces the one sentinel in the landing page with the validated origin.
 * @param {string} html
 * @param {string} origin
 * @returns {string}
 */
export function renderLandingPage(html, origin) {
  const parts = html.split(LIVE_APP_PLACEHOLDER);
  if (parts.length !== 2) {
    throw new Error("site/index.html must contain exactly one live-app placeholder");
  }
  return `${parts[0]}${origin}${parts[1]}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = process.argv[2] ?? "site/index.html";
  const origin = liveAppOrigin(process.env);

  if (!origin.ok) {
    console.error(`FAIL  ${origin.problem}`);
    process.exit(1);
  }

  try {
    const html = readFileSync(path, "utf8");
    writeFileSync(path, renderLandingPage(html, origin.origin), "utf8");
    console.log("PASS  landing page links to the configured live app origin");
  } catch (error) {
    console.error(
      `FAIL  ${error instanceof Error ? error.message : "landing page could not be built"}`,
    );
    process.exit(1);
  }
}
