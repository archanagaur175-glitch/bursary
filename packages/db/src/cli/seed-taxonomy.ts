/**
 * Validate and load the taxonomy seeds, then read the counts back.
 *
 * The loader is idempotent. The CLI exits non-zero on validation or write
 * failure and never prints the connection string.
 */
import { createDatabase } from "../client.js";
import { countTaxonomy, loadTaxonomy } from "../seed/taxonomy.js";

const { db, close } = createDatabase();

try {
  const written = await loadTaxonomy(db);
  const stored = await countTaxonomy(db);

  console.log(
    `PASS: taxonomy seeds validated — countries ${written.countries}, ` +
      `disciplines ${written.disciplines}, institutions ${written.institutions}`,
  );
  console.log(
    `PASS: database rows — countries ${stored.countries}, ` +
      `disciplines ${stored.disciplines}, institutions ${stored.institutions}`,
  );
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`FAIL: taxonomy seed error: ${message.replace(/postgres(?:ql)?:\/\/\S+/gi, "[redacted]")}`);
  process.exitCode = 1;
} finally {
  await close();
}
