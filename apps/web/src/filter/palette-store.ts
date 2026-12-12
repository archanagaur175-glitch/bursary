"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the command palette is open, kept outside React so the trigger in the
 * header and the dialog in the layout share one answer. The dialog itself is
 * the only place that renders from this flag; `openPalette` is all a trigger
 * needs to know.
 */
let open = false;
const listeners = new Set<() => void>();

export function paletteIsOpen(): boolean {
  return open;
}

export function setPaletteOpen(next: boolean): void {
  if (open === next) return;
  open = next;
  for (const listener of listeners) listener();
}

export function openPalette(): void {
  setPaletteOpen(true);
}

export function closePalette(): void {
  setPaletteOpen(false);
}

export function togglePalette(): void {
  setPaletteOpen(!open);
}

export function subscribePalette(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getServerSnapshot = (): boolean => false;

export function usePaletteOpen(): boolean {
  return useSyncExternalStore(subscribePalette, paletteIsOpen, getServerSnapshot);
}
