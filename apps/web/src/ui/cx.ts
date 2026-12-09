/**
 * Joins class names, dropping the falsy branches a conditional class would
 * otherwise leave behind as empty strings.
 */
export function cx(...parts: readonly (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
