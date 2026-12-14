"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { DEFAULT_FILTER, type ScholarshipFilter } from "@bursary/schema";

import { parseTokens } from "../search/tokens";
import { parseFilter } from "../search/url";
import { Button } from "../ui/button";
import { closePalette, togglePalette, usePaletteOpen } from "./palette-store";
import { TokenPreview } from "./token-preview";
import { useFilterNavigation } from "./use-filter-navigation";

const EXAMPLES = "level:pg  country:DE  amount:>5000  deadline:<2027-06-30";

/** Reads the filter the page is showing; only meaningful in the browser. */
function filterFromLocation(): ScholarshipFilter {
  return parseFilter(new URLSearchParams(window.location.search));
}

/**
 * The `Cmd/Ctrl+K` palette.
 *
 * It is mounted once in the root layout, so the header trigger and the shortcut
 * work on every page. Opening reads the current filter from the URL (the only
 * filter state, D029); the token grammar overlays changes on it, and applying
 * always lands on the Discover page with a shareable link. Escape, Cancel and a
 * backdrop click close the dialog; the native `close` event keeps the store in
 * step with whichever route was used.
 */
export function CommandPalette() {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const open = usePaletteOpen();
  const { go, pending } = useFilterNavigation();
  const [base, setBase] = useState<ScholarshipFilter>(DEFAULT_FILTER);
  const [input, setInput] = useState("");
  const parsed = parseTokens(base, input);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      setBase(pathname === "/" ? filterFromLocation() : DEFAULT_FILTER);
      setInput("");
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open, pathname]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.defaultPrevented) return;
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      togglePalette();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function apply() {
    go(parsed.filter, "/");
    closePalette();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="palette-title"
      aria-describedby="palette-help"
      data-motion="palette"
      onClose={closePalette}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      className="m-auto w-[min(40rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-6 text-ink shadow-pop backdrop:bg-black/40"
    >
      <h2 id="palette-title" className="text-xl font-semibold">
        Find scholarships
      </h2>
      <label htmlFor="palette-input" className="mt-4 block text-sm font-medium text-ink">
        Words and filters
      </label>
      <input
        id="palette-input"
        type="text"
        value={input}
        onChange={(event) => setInput(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            apply();
          }
        }}
        placeholder={EXAMPLES}
        autoComplete="off"
        spellCheck={false}
        className="mt-1 w-full rounded-sm border border-line-strong bg-surface-sunken px-3 py-2 font-mono text-sm text-ink"
      />
      <p id="palette-help" className="mt-2 text-sm text-ink-muted">
        Free words search; tokens edit the current filter. Try <code>level:pg</code>,{" "}
        <code>country:DE</code>, <code>cur:EUR amount:&gt;5000</code> or{" "}
        <code>deadline:&lt;2027-06-30</code>. A token Bursary cannot read is skipped and explained.
      </p>
      <TokenPreview parse={parsed} />
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={() => dialog.current?.close()}>
          Cancel
        </Button>
        <Button size="sm" onClick={apply} aria-busy={pending}>
          Apply filter
        </Button>
      </div>
    </dialog>
  );
}
