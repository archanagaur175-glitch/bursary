"use client";

import { useEffect, useRef, useState } from "react";

import { useReducedMotion } from "../ui/use-reduced-motion";
import { easeValue, TICKER_DURATION_MS } from "./ticker";

/**
 * The result count, eased from its previous value when a filter changes.
 *
 * The animated number is hidden from assistive technology; the final count is
 * announced once through the visually hidden live region. Reduced motion skips
 * the easing entirely (D026).
 */
export function CountTicker({ value }: { readonly value: number }) {
  const [display, setDisplay] = useState(value);
  const shown = useRef(value);
  const reduced = useReducedMotion();

  useEffect(() => {
    const set = (next: number) => {
      shown.current = next;
      setDisplay(next);
    };

    if (reduced || shown.current === value) {
      set(value);
      return;
    }

    const from = shown.current;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const next = easeValue(from, value, now - start, TICKER_DURATION_MS);
      set(next);
      if (next !== value) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);

  const noun = value === 1 ? "scholarship" : "scholarships";

  return (
    <span>
      <span aria-hidden="true" className="tabular-nums">
        {display}
      </span>
      <span aria-hidden="true"> {noun}</span>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {value} {noun}
      </span>
    </span>
  );
}
