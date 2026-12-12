"use client";

import { useSyncExternalStore } from "react";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** The slice of `MediaQueryList` the hook actually uses. */
export interface MediaQueryEventSource {
  readonly matches: boolean;
  addEventListener(type: "change", listener: () => void): void;
  removeEventListener(type: "change", listener: () => void): void;
}

export interface MotionStore {
  subscribe(listener: () => void): () => void;
  getSnapshot(): boolean;
  getServerSnapshot(): boolean;
}

/**
 * `useSyncExternalStore` needs a stable snapshot and a server fallback. The
 * server cannot know the preference, so it renders as if motion is allowed and
 * the first client render corrects it (D026).
 */
export function createMotionStore(media: MediaQueryEventSource): MotionStore {
  return {
    subscribe(listener) {
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    getSnapshot: () => media.matches,
    getServerSnapshot: () => false,
  };
}

let store: MotionStore | null = null;

function motionStore(): MotionStore {
  store ??= createMotionStore(window.matchMedia(REDUCED_MOTION_QUERY));
  return store;
}

function subscribe(listener: () => void): () => void {
  return motionStore().subscribe(listener);
}

const getSnapshot = (): boolean => motionStore().getSnapshot();
const getServerSnapshot = (): boolean => false;

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
