import type { HTMLAttributes } from "react";

import { cx } from "./cx";

export type BadgeTone = "neutral" | "accent" | "warn" | "danger" | "success";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly tone?: BadgeTone;
}

/**
 * Text tones sit on `surface`, which is the background the contrast audit
 * measured; `accent` reuses the audited on-accent pair.
 */
const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-sunken text-ink",
  accent: "bg-accent text-on-accent",
  warn: "border border-warn bg-surface text-warn",
  danger: "border border-danger bg-surface text-danger",
  success: "border border-success bg-surface text-success",
};

export function Badge({ tone = "neutral", className, ...rest }: BadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...rest}
    />
  );
}
