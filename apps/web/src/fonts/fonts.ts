import localFont from "next/font/local";

/**
 * Self-hosted faces (D005). The families are committed under `src/fonts` with
 * their OFL licences, so the app makes no third-party font request and the
 * build is deterministic offline.
 *
 * The variable names are the bridge to `app/tokens.css`: the token file keeps
 * the fallback stacks, and these declarations only provide the first family.
 */
export const bodyFont = localFont({
  src: "./inter/Inter.var.ttf",
  variable: "--font-body-face",
  display: "swap",
  weight: "100 900",
  style: "normal",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
  adjustFontFallback: "Arial",
});

export const displayFont = localFont({
  src: "./fraunces/Fraunces.var.ttf",
  variable: "--font-heading-face",
  display: "swap",
  weight: "100 900",
  style: "normal",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});
