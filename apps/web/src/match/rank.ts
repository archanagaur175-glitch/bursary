/**
 * Orders the awards the matcher did not rule out.
 *
 * A hard mismatch removes an award from the list entirely; a soft one only
 * lowers its score, so it can still appear below a better fit. Ties fall back
 * to the nearest stated deadline (unknown last), then the title, then the slug,
 * so the same inputs always produce the same order.
 */
import type { ScholarshipRow } from "../search/query";

import type { MatchProfile, MatchResult } from "./evaluate";
import { evaluateMatch } from "./evaluate";
import type { MatchCandidate } from "./query";

export interface RankedMatch {
  readonly row: ScholarshipRow;
  readonly result: MatchResult;
}

export interface MatchRanking {
  /** Awards with no hard mismatch, best fit first. */
  readonly matches: readonly RankedMatch[];
  /** Awards a stated requirement ruled out, kept so the page can count them. */
  readonly ruledOut: readonly RankedMatch[];
}

function deadlineRank(value: string | null): string {
  return value ?? "9999-12-31";
}

function compareMatches(a: RankedMatch, b: RankedMatch): number {
  const scoreA = a.result.score ?? -1;
  const scoreB = b.result.score ?? -1;
  if (scoreA !== scoreB) return scoreB - scoreA;

  const deadlineA = deadlineRank(a.row.nextDeadline);
  const deadlineB = deadlineRank(b.row.nextDeadline);
  if (deadlineA !== deadlineB) return deadlineA < deadlineB ? -1 : 1;

  const title = a.row.title.localeCompare(b.row.title, "en");
  if (title !== 0) return title;
  return a.row.slug.localeCompare(b.row.slug, "en");
}

export function rankMatches(
  profile: MatchProfile,
  candidates: readonly MatchCandidate[],
): MatchRanking {
  const matches: RankedMatch[] = [];
  const ruledOut: RankedMatch[] = [];

  for (const candidate of candidates) {
    const result = evaluateMatch(profile, candidate.eligibility);
    const entry = { row: candidate.row, result };
    (result.excluded ? ruledOut : matches).push(entry);
  }

  matches.sort(compareMatches);
  return { matches, ruledOut };
}
