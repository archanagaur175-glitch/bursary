/**
 * Writes `apps/web/src/search/country-names.ts` from the committed ISO seed.
 *
 * The web app must not ask the browser's ICU for a country name: Node and
 * Chromium ship different CLDR versions, so the server HTML and the client
 * render disagreed ("Hong Kong SAR China" against "Hong Kong"), which React
 * treats as a hydration failure and repairs by re-rendering the document —
 * discarding the theme the inline bootstrap had already applied. One committed
 * map keeps the server render, the client render and the JSON-LD identical.
 *
 * Run with `node scripts/generate-country-names.mjs` after changing the seed.
 */
import { readFile, writeFile } from "node:fs/promises";

const seedUrl = new URL("../packages/db/seeds/countries.json", import.meta.url);
const outUrl = new URL("../apps/web/src/search/country-names.ts", import.meta.url);

const seed = JSON.parse(await readFile(seedUrl, "utf8"));

const rows = seed
  .map((row) => ({ code: row.code, name: row.name }))
  .sort((a, b) => a.code.localeCompare(b.code));

const lines = rows.map((row) => `  ${row.code}: ${JSON.stringify(row.name)},`);

const source = `/**
 * ISO 3166-1 alpha-2 codes to English names.
 *
 * Generated from \`packages/db/seeds/countries.json\` by
 * \`scripts/generate-country-names.mjs\`; \`labels.test.ts\` fails when the two
 * drift. Never read names from \`Intl.DisplayNames\` at render time: the server
 * and the browser ship different ICU data, and the mismatch breaks hydration.
 */
export const COUNTRY_NAMES: Readonly<Record<string, string>> = {
${lines.join("\n")}
};
`;

await writeFile(outUrl, source, "utf8");
console.log(`Wrote ${rows.length} country names to apps/web/src/search/country-names.ts`);
