/**
 * Response copy shared by the applications API and its tracker child routes.
 *
 * The JSON helpers live in `src/http/json.ts` because saved-filter alerts use
 * them too; the tracker's own wording stays here.
 */
export { INVALID_BODY, jsonError, jsonOk } from "../http/json";

export const SIGNED_OUT = "Sign in to use the tracker.";
export const MISSING_APPLICATION = "No such application.";
export const UNAVAILABLE = "The tracker is unavailable just now.";
export const NO_DEADLINE =
  "This award states no deadline, so a reminder has nothing to count down to.";
export const REMINDER_PAST = "That reminder time has already passed. Choose a later lead time.";
