"use client";

import { useEffect, useRef } from "react";

/**
 * The last boundary: it replaces the root layout when the layout itself fails,
 * so it supplies its own document and cannot rely on the token stylesheet or
 * the router. The colours repeat the audited light tokens because the theme
 * script never ran; a plain anchor performs a fresh document request.
 */
const COLORS = {
  paper: "#faf6ee",
  ink: "#1b1712",
  muted: "#574e42",
  accent: "#0b5f52",
  onAccent: "#ffffff",
} as const;

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    console.error("root error:", error.name, error.digest ?? "no-digest");
    heading.current?.focus();
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>Something went wrong | Bursary</title>
        <meta name="robots" content="noindex" />
      </head>
      <body
        style={{
          margin: 0,
          backgroundColor: COLORS.paper,
          color: COLORS.ink,
          fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif",
          lineHeight: 1.6,
        }}
      >
        <main style={{ margin: "0 auto", maxWidth: "42rem", padding: "4rem 1.5rem" }}>
          <p
            style={{
              margin: 0,
              fontSize: "0.875rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: COLORS.muted,
            }}
          >
            Something went wrong
          </p>
          <h1
            ref={heading}
            tabIndex={-1}
            style={{ margin: "0.5rem 0 0", fontSize: "2.25rem", lineHeight: 1.15 }}
          >
            The app could not load.
          </h1>
          <p style={{ margin: "1rem 0 0", fontSize: "1.125rem", color: COLORS.muted }}>
            Nothing was saved or changed. Try again, or open the catalogue from the link below.
          </p>
          {error.digest ? (
            <p style={{ margin: "0.5rem 0 0", fontSize: "0.75rem", color: COLORS.muted }}>
              Reference <code>{error.digest}</code>
            </p>
          ) : null}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "1rem",
              marginTop: "1.5rem",
            }}
          >
            <button
              type="button"
              onClick={reset}
              style={{
                minHeight: "2.5rem",
                padding: "0 1rem",
                borderRadius: "0.25rem",
                border: "none",
                backgroundColor: COLORS.accent,
                color: COLORS.onAccent,
                fontSize: "1rem",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <a href="/" style={{ color: COLORS.accent }}>
              Open the catalogue
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
