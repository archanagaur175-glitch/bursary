import type { InputHTMLAttributes, ReactNode } from "react";

import { cx } from "./cx";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  readonly id: string;
  readonly label: ReactNode;
  /** Classes for the wrapping label, for layouts that need the full row. */
  readonly labelClassName?: string;
}

/**
 * The label wraps the control, so the hit target grows by the text and the
 * association holds without a second id. `id` is still required for callers
 * that reference it from an error message.
 */
export function Checkbox({ id, label, className, labelClassName, ...rest }: CheckboxProps) {
  return (
    <label htmlFor={id} className={cx("inline-flex items-center gap-2 text-ink", labelClassName)}>
      <input id={id} type="checkbox" className={cx("size-4 accent-accent", className)} {...rest} />
      <span>{label}</span>
    </label>
  );
}
