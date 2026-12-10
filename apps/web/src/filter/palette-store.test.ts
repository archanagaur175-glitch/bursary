import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  closePalette,
  openPalette,
  paletteIsOpen,
  setPaletteOpen,
  subscribePalette,
  togglePalette,
} from "./palette-store";

describe("the palette store", () => {
  beforeEach(() => {
    setPaletteOpen(false);
  });

  it("starts closed and opens, closes and toggles", () => {
    expect(paletteIsOpen()).toBe(false);
    openPalette();
    expect(paletteIsOpen()).toBe(true);
    closePalette();
    expect(paletteIsOpen()).toBe(false);
    togglePalette();
    expect(paletteIsOpen()).toBe(true);
    togglePalette();
    expect(paletteIsOpen()).toBe(false);
  });

  it("notifies a subscriber on every real change only", () => {
    const listener = vi.fn();
    const unsubscribe = subscribePalette(listener);

    openPalette();
    expect(listener).toHaveBeenCalledTimes(1);
    setPaletteOpen(true);
    expect(listener).toHaveBeenCalledTimes(1);
    closePalette();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    openPalette();
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
