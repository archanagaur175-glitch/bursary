#!/usr/bin/env node
/**
 * Checks the variables a deployment needs, without printing their values.
 *
 * Run it with the deployment's environment in scope before the first build and
 * after changing any value:
 *
 *     pnpm deploy:check
 *
 * It exits 1 only when a required value is missing or malformed, or when the
 * optional mail pair is half-set. `HSTS_PRELOAD` is a warning-level mistake but
 * still fails the check, because a header that silently omits preload is not
 * what the operator asked for.
 */
import { deploymentProblems } from "./deployment-rules.mjs";

const problems = deploymentProblems(process.env);

if (problems.length === 0) {
  console.log("PASS  deployment environment is complete");
  process.exit(0);
}

for (const problem of problems) {
  console.error(`FAIL  ${problem}`);
}

console.error(`\n${problems.length} problem(s). Fix them, then rebuild if a build-time value changed.`);
process.exit(1);
