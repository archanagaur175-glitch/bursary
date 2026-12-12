import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";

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

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(field, "h-10", className)} {...rest}>
      {children}
    </select>
  );
}
