/**
 * Board or list is a display choice, so it lives in the URL beside the filter
 * state (D029): a shared link reopens the view the sender was reading, and the
 * back button returns to it. Anything unrecognised falls back to the board.
 */
export type TrackerView = "board" | "list";

export function parseView(value: string | string[] | undefined): TrackerView {
  return value === "list" ? "list" : "board";
}

export function viewHref(view: TrackerView): string {
  return view === "list" ? "/tracker?view=list" : "/tracker";
}
