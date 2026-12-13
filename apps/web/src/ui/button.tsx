import type { ComponentPropsWithRef } from "react";

import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "ghost";
export type ButtonSize = "sm" | "md";

/**
 * `ref` is a normal prop in React 19, so a caller that must restore focus after
 * a re-render (the tracker's keyboard move) can hold the button itself.
 */
export interface ButtonProps extends ComponentPropsWithRef<"button"> {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

/**
 * Only the audited colour pairs are used: `on-accent` on `accent`, `ink` on
 * `surface`/`surface-sunken`, and `accent` on `paper`/`surface` (D023).
 */
const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:brightness-95",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-surface-sunken",
  ghost: "text-accent hover:bg-surface",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  className,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center rounded-sm font-medium transition-colors",
        "disabled:pointer-events-none disabled:opacity-55",
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    />
  );
}
