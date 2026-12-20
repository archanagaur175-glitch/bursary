/**
 * `review` — the operator side of the admin review queue.
 *
 * The queue exists so a human can look at a candidate the pipeline was not
 * willing to accept on its own. The command opens the same database the
 * pipeline writes with `DATABASE_URL`; there is no separate admin account or
 * web surface, so the operator's database credential is the authorization.
 * Approving a row that carries a queued candidate publishes it; a refusal from
 * publication is printed as a safe message and leaves the row pending.
 *
 * A query failure prints the error name only: a driver message can carry the
 * connection string, which must never reach stdout or a log.
 */
import { createDatabase } from "@bursary/db";

import { parseReviewArgs, REVIEW_USAGE, type ReviewArgs } from "../review/args.js";
import { formatResolvedReview, formatReviewList } from "../review/format.js";
import {
  listReviewItems,
  resolveReviewItem,
  ReviewPublishError,
  serializeReviewRow,
} from "../review/queue.js";

function parse(argv: readonly string[]): ReviewArgs | null {
  try {
    return parseReviewArgs(argv);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(REVIEW_USAGE);
    return null;
  }
}

export async function runReview(argv: readonly string[]): Promise<number> {
  const args = parse(argv);
  if (args === null) return 1;

  let connection: ReturnType<typeof createDatabase>;
  try {
    connection = createDatabase();
  } catch (error) {
    // This error is constructed by us and names no credential.
    console.error(error instanceof Error ? error.message : "Could not open the database.");
    return 1;
  }

  try {
    if (args.action === "list") {
      const items = await listReviewItems(connection.db, args);
      if (args.json) {
        console.log(
          JSON.stringify(
            { status: args.status, count: items.length, items: items.map(serializeReviewRow) },
            null,
            2,
          ),
        );
      } else {
        console.log(formatReviewList(items, args.status));
      }
      return 0;
    }

    const item = await resolveReviewItem(connection.db, {
      id: args.id,
      decision: args.decision,
      notes: args.notes,
      actor: args.actor,
      now: new Date(),
    });

    if (item === null) {
      console.error(`No pending review item with id ${args.id}.`);
      return 1;
    }

    if (args.json) {
      console.log(JSON.stringify({ item: serializeReviewRow(item) }, null, 2));
    } else {
      console.log(formatResolvedReview(item, args.decision));
    }
    return 0;
  } catch (error) {
    if (error instanceof ReviewPublishError) {
      // Safe, actionable refusal; the row is left pending.
      console.error(error.message);
      return 1;
    }
    console.error(
      `The review queue is unavailable: ${error instanceof Error ? error.name : "unknown error"}.`,
    );
    return 1;
  } finally {
    await connection.close();
  }
}
