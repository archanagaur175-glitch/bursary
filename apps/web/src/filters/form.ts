/**
 * The saved-filter form's string handling.
 *
 * The dialog posts a name and the page's own query string, because the URL is
 * the filter state (D029). Parsing that string back through the shared grammar
 * means a saved filter is exactly the filter the applicant was looking at, and
 * the page number is reset: where they had scrolled to is display state, not
 * part of what they saved (D032).
 */
import { savedFilterInputSchema, type SavedFilterInput } from "@bursary/schema";

import { parseFilter } from "../search/url";

export type SaveFilterParse =
  | { readonly ok: true; readonly input: SavedFilterInput }
  | { readonly ok: false; readonly message: string };

const UNREADABLE = "We could not read that filter. Adjust it and try again.";
const NO_NAME = "Give this filter a name so you can recognise it later.";

/** The dialog sends exactly these two strings; anything else is not a draft. */
function isDraft(value: unknown): value is { readonly name: string; readonly search: string } {
  if (typeof value !== "object" || value === null) return false;
  const keys = Object.keys(value);
  if (keys.length !== 2 || !keys.includes("name") || !keys.includes("search")) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.name === "string" &&
    record.name.length <= 200 &&
    typeof record.search === "string" &&
    record.search.length <= 4000
  );
}

export function toSavedFilterInput(draft: unknown): SaveFilterParse {
  if (!isDraft(draft)) return { ok: false, message: UNREADABLE };

  const query = { ...parseFilter(new URLSearchParams(draft.search)), page: 1 };
  const input = savedFilterInputSchema.safeParse({ name: draft.name, query });
  if (!input.success) return { ok: false, message: NO_NAME };

  return { ok: true, input: input.data };
}
