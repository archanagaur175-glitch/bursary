"use client";

import { Button } from "../ui/button";
import { SearchIcon } from "../ui/icons";
import { openPalette } from "./palette-store";

/** The header entry point; the shortcut is registered by the palette itself. */
export function PaletteTrigger() {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={openPalette}
      aria-label="Search filters"
      aria-keyshortcuts="Control+K Meta+K"
      aria-haspopup="dialog"
    >
      <span aria-hidden="true">
        <SearchIcon />
      </span>
      <span className="hidden sm:inline">Search</span>
      {/*
        The keycap is a decorative hint, so its text is generated content
        rather than a text node: WCAG 2.5.3 would otherwise require "Ctrl K" to
        appear in the accessible name, and the shortcut is already exposed
        through `aria-keyshortcuts`.
      */}
      <kbd
        aria-hidden="true"
        className="ml-1 hidden rounded-xs border border-line bg-surface-sunken px-1.5 py-0.5 font-mono text-xs text-ink-muted before:content-['Ctrl_K'] md:inline"
      />
    </Button>
  );
}
