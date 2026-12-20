/**
 * Argument grammar for the `review` command.
 *
 * Parsing lives apart from the database so every refusal (unknown status, a
 * missing id, an out-of-range limit) is unit-tested without a connection. The
 * two subcommands are deliberately small: `list` and `resolve` are the whole
 * operator surface.
 */
import {
  REVIEW_REASONS,
  REVIEW_STATUSES,
  type ReviewReason,
  type ReviewStatus,
} from "@bursary/schema";

export const REVIEW_DECISIONS = ["approve", "reject", "merge"] as const;
export type ReviewDecision = (typeof REVIEW_DECISIONS)[number];

export interface ReviewListArgs {
  readonly action: "list";
  readonly status: ReviewStatus | "all";
  readonly reason: ReviewReason | null;
  readonly limit: number;
  readonly json: boolean;
}

export interface ReviewResolveArgs {
  readonly action: "resolve";
  readonly id: string;
  readonly decision: ReviewDecision;
  readonly notes: string | null;
  readonly actor: string;
  readonly json: boolean;
}

export type ReviewArgs = ReviewListArgs | ReviewResolveArgs;

export const REVIEW_DEFAULT_LIMIT = 50;
export const REVIEW_MAX_LIMIT = 200;

export const REVIEW_USAGE = `Usage: bursary-pipeline review <list|resolve> [options]

  review list [--status <pending|approved|rejected|merged|all>] [--reason <reason>]
              [--limit <1-200>] [--json]
                                     List review-queue rows, newest first
  review resolve --id <uuid> --decision <approve|reject|merge>
              [--notes <text>] [--actor <name>] [--json]
                                     Record a decision for one pending row

  Approving a row with a queued candidate publishes it to the catalogue; other
  decisions and manual rows leave the catalogue unchanged.`;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readValue(
  argv: readonly string[],
  index: number,
  flag: string,
): { readonly value: string; readonly next: number } {
  const arg = argv[index] ?? "";
  if (arg.startsWith(`${flag}=`)) return { value: arg.slice(flag.length + 1), next: index };
  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) throw new Error(`${flag} needs a value.`);
  return { value, next: index + 1 };
}

function isStatus(value: string): value is ReviewStatus {
  return (REVIEW_STATUSES as readonly string[]).includes(value);
}

function parseLimit(value: string): number {
  if (!/^\d+$/.test(value)) throw new Error(`--limit must be a whole number, not "${value}".`);
  const limit = Number(value);
  if (limit < 1 || limit > REVIEW_MAX_LIMIT) {
    throw new Error(`--limit must be between 1 and ${REVIEW_MAX_LIMIT}.`);
  }
  return limit;
}

function parseList(rest: readonly string[]): ReviewListArgs {
  let status: ReviewStatus | "all" = "pending";
  let reason: ReviewReason | null = null;
  let limit = REVIEW_DEFAULT_LIMIT;
  let json = false;

  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index] ?? "";
    if (arg === "--json") {
      json = true;
    } else if (arg === "--status" || arg.startsWith("--status=")) {
      const read = readValue(rest, index, "--status");
      if (read.value !== "all" && !isStatus(read.value)) {
        throw new Error(
          `Unknown review status "${read.value}". Use pending, approved, rejected, merged or all.`,
        );
      }
      status = read.value === "all" ? "all" : read.value;
      index = read.next;
    } else if (arg === "--reason" || arg.startsWith("--reason=")) {
      const read = readValue(rest, index, "--reason");
      if (!(REVIEW_REASONS as readonly string[]).includes(read.value)) {
        throw new Error(
          `Unknown review reason "${read.value}". Use ${REVIEW_REASONS.join(", ")}.`,
        );
      }
      reason = read.value as ReviewReason;
      index = read.next;
    } else if (arg === "--limit" || arg.startsWith("--limit=")) {
      const read = readValue(rest, index, "--limit");
      limit = parseLimit(read.value);
      index = read.next;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return { action: "list", status, reason, limit, json };
}

function parseResolve(rest: readonly string[]): ReviewResolveArgs {
  let id: string | null = null;
  let decision: ReviewDecision | null = null;
  let notes: string | null = null;
  let actor = "admin";
  let json = false;

  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index] ?? "";
    if (arg === "--json") {
      json = true;
    } else if (arg === "--id" || arg.startsWith("--id=")) {
      const read = readValue(rest, index, "--id");
      if (!UUID.test(read.value)) throw new Error(`--id must be a UUID, not "${read.value}".`);
      id = read.value;
      index = read.next;
    } else if (arg === "--decision" || arg.startsWith("--decision=")) {
      const read = readValue(rest, index, "--decision");
      if (!(REVIEW_DECISIONS as readonly string[]).includes(read.value)) {
        throw new Error(
          `Unknown decision "${read.value}". Use approve, reject or merge.`,
        );
      }
      decision = read.value as ReviewDecision;
      index = read.next;
    } else if (arg === "--notes" || arg.startsWith("--notes=")) {
      const read = readValue(rest, index, "--notes");
      const trimmed = read.value.trim();
      if (trimmed.length > 2000) throw new Error("--notes must be 2000 characters or fewer.");
      notes = trimmed.length === 0 ? null : trimmed;
      index = read.next;
    } else if (arg === "--actor" || arg.startsWith("--actor=")) {
      const read = readValue(rest, index, "--actor");
      const trimmed = read.value.trim();
      if (trimmed.length === 0 || trimmed.length > 100) {
        throw new Error("--actor must be between 1 and 100 characters.");
      }
      actor = trimmed;
      index = read.next;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (id === null) throw new Error("review resolve needs --id <uuid>.");
  if (decision === null) throw new Error("review resolve needs --decision <approve|reject|merge>.");

  return { action: "resolve", id, decision, notes, actor, json };
}

export function parseReviewArgs(argv: readonly string[]): ReviewArgs {
  const [action, ...rest] = argv;
  if (action === "list") return parseList(rest);
  if (action === "resolve") return parseResolve(rest);
  throw new Error("review needs a subcommand: list or resolve.");
}
