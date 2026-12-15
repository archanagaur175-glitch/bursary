/**
 * Bundle and run the scheduled alerts job.
 *
 * esbuild is a root devDependency; workspace packages and dependencies stay
 * external so the bundled file imports the compiled `@bursary/db` and schema
 * from the workspace at runtime. Output lives in git-ignored `apps/web/.jobs/`.
 */
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, "..", "src", "jobs", "alerts-cli.ts");
const outfile = join(here, "..", ".jobs", "alerts.mjs");

await build({
  entryPoints: [entry],
  outfile,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  packages: "external",
  logLevel: "warning",
});

await import(pathToFileURL(outfile).href);
