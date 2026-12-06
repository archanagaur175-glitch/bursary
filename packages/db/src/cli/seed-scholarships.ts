/**
 * Load the verified scholarship seed dataset, then read counts back.
 *
 * Only `seeds/scholarships.json` is read, which the validation CLI writes.
 * Nothing here can invent a record: an invalid file fails the Zod parse.
 */
import { createDatabase } from "../client.js";
import { countScholarships, loadScholarships } from "../seed/scholarships.js";
import { defaultSeedsDir } from "../seed/taxonomy.js";

const { db, close } = createDatabase();

try {
  const written = await loadScholarships(db, defaultSeedsDir);
  const stored = await countScholarships(db);

  console.log(
    `PASS: scholarship seeds validated — ${written.written} records, ` +
      `${written.withInstitution} linked to a known institution`,
  );
  console.log(
    `PASS: database rows — scholarships ${stored.scholarships}, ` +
      `eligibility ${stored.eligibility}, evidence ${stored.evidence}`,
  );
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    `FAIL: scholarship seed error: ${message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]")}`,
  );
  process.exitCode = 1;
} finally {
  await close();
}
