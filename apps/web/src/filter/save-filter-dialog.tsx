"use client";

import { useRef, useState } from "react";

import { Button } from "../ui/button";

type CopyState = "idle" | "copied" | "failed";

/**
 * Saved filters need an account, which arrives with P3-T06. Rather than show a
 * dialog that pretends to save, this explains the real state and hands over the
 * working alternative: the filter is already in the URL, so the link is the
 * save.
 */
export function SaveFilterDialog({ idPrefix = "" }: { readonly idPrefix?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [href, setHref] = useState("");
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const titleId = `${idPrefix}save-filter-title`;
  const linkId = `${idPrefix}save-filter-link`;

  function open() {
    setHref(window.location.href);
    setCopyState("idle");
    dialog.current?.showModal();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(href);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <>
      <Button variant="secondary" size="sm" className="w-full" onClick={open}>
        Save filter
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-6 text-ink shadow-pop backdrop:bg-black/40"
      >
        <h2 id={titleId} className="text-xl font-semibold">
          Keep this filter
        </h2>
        <p className="mt-3 text-sm text-ink-muted">
          Saved filters arrive with your Bursary account in Phase 3. Until then the filter lives in
          this link, so bookmark it or paste it somewhere safe. Opening it restores every choice.
        </p>
        <label htmlFor={linkId} className="mt-4 block text-sm font-medium text-ink">
          Filter link
        </label>
        <input
          id={linkId}
          type="text"
          readOnly
          value={href}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-1 w-full rounded-sm border border-line-strong bg-surface-sunken px-3 py-2 font-mono text-sm text-ink"
        />
        <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
          {copyState === "copied" ? "Link copied." : ""}
          {copyState === "failed" ? "Copy failed. Select the link and copy it yourself." : ""}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => dialog.current?.close()}>
            Close
          </Button>
          <Button size="sm" onClick={copy}>
            Copy link
          </Button>
        </div>
      </dialog>
    </>
  );
}
