import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { notFound } from "next/navigation";
import { ImageResponse } from "next/og";

import { serverDatabase } from "@/src/db/server";
import { flattenVariableFont } from "@/src/fonts/static";
import { loadScholarshipDetail } from "@/src/scholarship/detail-query";
import { OG_CACHE_CONTROL, OG_COLORS, OG_SIZE, ogCopy, type OgCopy } from "@/src/scholarship/og";

export const alt = "A Bursary scholarship card with its award and deadline";
export const size = OG_SIZE;
export const contentType = "image/png";
export const runtime = "nodejs";

/** Shown only when the database cannot be read: a branded card, never a guess. */
const FALLBACK: OgCopy = {
  title: "Bursary",
  provider: "Verified scholarship discovery",
  award: "Amount not stated",
  deadline: "Deadline not stated",
};

async function loadFonts() {
  const [inter, fraunces] = await Promise.all([
    readFile(join(process.cwd(), "src/fonts/inter/Inter.var.ttf")),
    readFile(join(process.cwd(), "src/fonts/fraunces/Fraunces.var.ttf")),
  ]);
  return [
    {
      name: "Inter",
      data: flattenVariableFont(inter),
      style: "normal" as const,
      weight: 400 as const,
    },
    {
      name: "Fraunces",
      data: flattenVariableFont(fraunces),
      style: "normal" as const,
      weight: 400 as const,
    },
  ];
}

/**
 * Reading and flattening ~1.2 MB of font per request would be wasteful, so the
 * result is cached for the life of the server process. A failure clears the
 * cache and falls back to Satori's built-in face: a card with a different type
 * face still beats a broken image.
 */
let fonts: Promise<Awaited<ReturnType<typeof loadFonts>>> | null = null;

async function cardFonts() {
  fonts ??= loadFonts().catch((error: unknown) => {
    fonts = null;
    console.error("open graph fonts failed:", error instanceof Error ? error.message : "unknown");
    throw error;
  });
  return fonts;
}

/**
 * The social card for one scholarship. The same loader as the page supplies the
 * facts, so the image cannot disagree with the document. A missing or deleted
 * record is a 404, matching the page it belongs to (the sitemap lists the same
 * live slugs); a database failure still produces a branded card rather than a
 * broken image, because the record's existence is unknown, not absent.
 */
export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const today = new Date().toISOString().slice(0, 10);

  /*
   * `undefined` means the read failed (draw the branded fallback), `null`
   * means the record does not exist (404, like the page). Splitting the two
   * keeps `notFound()` outside any catch, where its control-flow error would be
   * mistaken for a database failure.
   */
  let detail: Awaited<ReturnType<typeof loadScholarshipDetail>> | undefined;
  try {
    detail = await loadScholarshipDetail(serverDatabase(), slug);
  } catch (error) {
    console.error("open graph image failed:", error instanceof Error ? error.name : "unknown");
  }

  if (detail === null) notFound();
  const copy: OgCopy = detail ? ogCopy(detail, today) : FALLBACK;

  let faces: Awaited<ReturnType<typeof cardFonts>> | undefined;
  try {
    faces = await cardFonts();
  } catch {
    faces = undefined;
  }

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: OG_COLORS.paper,
        color: OG_COLORS.ink,
        padding: "64px 72px",
        fontFamily: "Inter",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: 24,
        }}
      >
        <span style={{ color: OG_COLORS.accent, letterSpacing: "0.18em", fontWeight: 600 }}>
          BURSARY
        </span>
        <span style={{ color: OG_COLORS.muted }}>Verified from the provider page</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontFamily: "Fraunces",
            fontSize: 64,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
          }}
        >
          {copy.title}
        </div>
        <div style={{ display: "flex", marginTop: 18, fontSize: 28, color: OG_COLORS.muted }}>
          {copy.provider}
        </div>
      </div>

      <div style={{ display: "flex", gap: 20 }}>
        {[
          { label: "AWARD", value: copy.award },
          { label: "DEADLINE", value: copy.deadline },
        ].map((fact) => (
          <div
            key={fact.label}
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              background: OG_COLORS.surface,
              border: `1px solid ${OG_COLORS.line}`,
              borderRadius: 16,
              padding: "20px 24px",
            }}
          >
            <span style={{ fontSize: 16, letterSpacing: "0.14em", color: OG_COLORS.muted }}>
              {fact.label}
            </span>
            <span style={{ display: "flex", marginTop: 6, fontSize: 30 }}>{fact.value}</span>
          </div>
        ))}
      </div>
    </div>,
    { ...OG_SIZE, fonts: faces, headers: { "Cache-Control": OG_CACHE_CONTROL } },
  );
}
