import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

import { cx } from "./cx";

const field = [
  "w-full rounded-sm border border-line-strong bg-surface px-3 text-ink",
  "placeholder:text-ink-muted aria-invalid:border-danger",
  "disabled:cursor-not-allowed disabled:opacity-55",
].join(" ");

export function Input({
  className,
  type = "text",
  ...rest
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cx(field, "h-10", className)} {...rest} />;
}

export function Textarea({
  className,
  rows = 3,
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={rows} className={cx(field, "py-2", className)} {...rest} />;
}

export function Select({
  className,
  children,
  multiple,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      multiple={multiple}
      // A fixed row height belongs to a closed select; a multiple list needs
      // its own height to show the rows it was given.
      className={cx(field, multiple ? "h-auto py-2" : "h-10", className)}
      {...rest}
    >
      {children}
    </select>
  );
}
