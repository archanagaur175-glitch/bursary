"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

import { Button } from "../ui/button";

/**
 * The intercepted route's frame: a native `<dialog>` in the top layer, so
 * Escape, focus trapping and the inert background come from the browser rather
 * than from hand-written focus code. Any close path (the button, Escape or a
 * backdrop click) goes back through history, which returns to the filtered
 * page the reader came from.
 */
export function DrawerShell({ children }: { readonly children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  function dismiss() {
    if (window.history.length > 1) router.back();
    else router.push("/");
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Scholarship details"
      data-motion="drawer"
      onClose={dismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      className="m-0 mt-auto h-[92dvh] max-h-none w-full max-w-none rounded-t-xl border-t border-line bg-paper p-0 text-ink backdrop:bg-black/40 sm:mt-0 sm:ml-auto sm:mr-0 sm:h-dvh sm:max-w-xl sm:rounded-none sm:border-l sm:border-t-0"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <span className="font-display text-lg font-medium text-ink">Scholarship details</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dialog.current?.close()}
            aria-label="Close details"
          >
            Close
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </dialog>
  );
}
