import type { Metadata } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { THEME_SCRIPT } from "@/src/theme/script";
import { bodyFont, displayFont } from "@/src/fonts/fonts";
import { CommandPalette } from "@/src/filter/command-palette";
import { siteUrl } from "@/src/site";
import { SkipLink } from "@/src/ui/skip-link";
import { TopBar } from "@/src/ui/top-bar";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Bursary", template: "%s | Bursary" },
  description: "Hyper-tailored scholarship discovery and application tracking.",
};

export default async function RootLayout({
  children,
  drawer,
}: Readonly<{ children: ReactNode; drawer: ReactNode }>) {
  // Issued per request by proxy.ts; the same value is in the CSP header.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${displayFont.variable}`}
      suppressHydrationWarning
    >
      <body>
        {/*
          Synchronous and first in the body: it stamps the theme on <html>
          before anything paints, so a dark preference never flashes light.
          The nonce lets it run under the request's Content-Security-Policy.
        */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <SkipLink />
        <TopBar />
        <CommandPalette />
        {children}
        {drawer}
      </body>
    </html>
  );
}
