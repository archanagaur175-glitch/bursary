"use client";

import { useRef, useState, type FormEvent } from "react";

import Link from "next/link";

import { saveFilterAction } from "../filters/actions";
import { Button } from "../ui/button";
import { Input } from "../ui/field-controls";

type CopyState = "idle" | "copied" | "failed";

/**
 * Saving a filter has two paths, and both are real.
 *
 * With an account the row is stored by a server action that re-reads the
 * session; without one the filter already lives in the URL, so the dialog can
 * still hand over a working link. The name is required for the stored row, and
 * the page number is not part of what is saved (D029, D032).
 */
export function SaveFilterDialog({ idPrefix = "" }: { readonly idPrefix?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [href, setHref] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const titleId = `${idPrefix}save-filter-title`;
  const nameId = `${idPrefix}save-filter-name`;
  const linkId = `${idPrefix}save-filter-link`;

  function open() {
    setHref(window.location.href);
    setName("");
    setSaved(false);
    setMessage(null);
    setError(null);
    setCopyState("idle");
    dialog.current?.showModal();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length === 0) {
      setError("Give this filter a name so you can recognise it later.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const result = await saveFilterAction({ name, search: window.location.search });
      if (result.ok) {
        setMessage(result.message);
        setSaved(true);
      } else {
        setError(result.message);
      }
    } finally {
      setBusy(false);
    }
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
        data-motion="modal"
        className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-lg border border-line bg-surface p-6 text-ink shadow-pop backdrop:bg-black/40"
      >
        <h2 id={titleId} className="text-xl font-semibold">
          Keep this filter
        </h2>
        <p className="mt-3 text-sm text-ink-muted">
          Save it to your account to turn on alerts, or keep the link — it restores every choice
          even without an account.
        </p>

        <form onSubmit={save} className="mt-4">
          <label htmlFor={nameId} className="block text-sm font-medium text-ink">
            Name
          </label>
          <div className="mt-1 flex flex-wrap gap-2">
            <Input
              id={nameId}
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
              placeholder="PhD in Germany"
              maxLength={80}
              className="min-w-40 flex-1"
              disabled={busy}
            />
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? "Saving…" : "Save to account"}
            </Button>
          </div>
          <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
            {message ?? ""}{" "}
            {saved ? (
              <Link href="/filters" className="text-accent">
                Open your saved filters
              </Link>
            ) : null}
          </p>
          <p role="alert" className="min-h-5 text-sm text-danger">
            {error ?? ""}
          </p>
        </form>

        <div className="mt-2 border-t border-line pt-4">
          <label htmlFor={linkId} className="block text-sm font-medium text-ink">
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
        </div>

        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => dialog.current?.close()}>
            Close
          </Button>
          <Button variant="secondary" size="sm" onClick={copy}>
            Copy link
          </Button>
        </div>
      </dialog>
    </>
  );
}
