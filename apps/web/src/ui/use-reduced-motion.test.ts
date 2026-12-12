import { describe, expect, it, vi } from "vitest";

import { createMotionStore } from "./use-reduced-motion";

function fakeMedia(initial: boolean) {
  const listeners = new Set<() => void>();
  const media = {
    matches: initial,
    addEventListener: vi.fn((_type: "change", listener: () => void) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: "change", listener: () => void) => {
      listeners.delete(listener);
    }),
  };
  const set = (value: boolean) => {
    media.matches = value;
    for (const listener of listeners) listener();
  };
  return { media, set, listeners };
}

describe("the reduced-motion store", () => {
  it("reports the live preference and assumes motion on the server", () => {
    const { media } = fakeMedia(true);
    const store = createMotionStore(media);
    expect(store.getSnapshot()).toBe(true);
    expect(store.getServerSnapshot()).toBe(false);
  });

  it("forwards change events and unsubscribes", () => {
    const { media, set, listeners } = fakeMedia(false);
    const store = createMotionStore(media);
    const listener = vi.fn();

    const unsubscribe = store.subscribe(listener);
    expect(media.addEventListener).toHaveBeenCalledWith("change", listener);

    set(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).toBe(true);

    unsubscribe();
    expect(media.removeEventListener).toHaveBeenCalledWith("change", listener);
    expect(listeners.size).toBe(0);
  });
});
