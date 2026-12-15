#!/usr/bin/env node
/**
 * Proves a fresh clone of this branch installs, type-checks, lints, tests and
 * builds with only the committed files and no deployment configuration.
 *
 *     pnpm check:fresh-clone
 *
 * The clone deliberately drops `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`,
 * `BETTER_AUTH_SECRET`, `HSTS_PRELOAD` and the mail credentials from its
 * environment: the database suites skip without a database (they say so), and
 * the build must not need one. The development database is never touched.
 *
 * A failure keeps the clone directory for inspection; a pass removes it.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const isWindows = process.platform === "win32";

function run(command, args, cwd, env) {
  const quoted = isWindows ? args.map((arg) => (arg.includes(" ") ? `"${arg}"` : arg)) : args;
  const result = spawnSync(command, quoted, {
    cwd,
    env,
    stdio: "inherit",
    shell: isWindows,
  });
  return result.status === 0;
}

function git(args, cwd) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr.trim() || "git failed");
  return result.stdout.trim();
}

const branch = git(["rev-parse", "--abbrev-ref", "HEAD"], root);
const cloneDir = mkdtempSync(join(tmpdir(), "bursary-clone-"));

const devOnly = [
  "DATABASE_URL",
  "NEXT_PUBLIC_SITE_URL",
  "BETTER_AUTH_SECRET",
  "HSTS_PRELOAD",
  "RESEND_API_KEY",
  "MAIL_FROM",
];
const env = { ...process.env };
for (const name of devOnly) delete env[name];

const steps = [
  ["install", (dir) => run("pnpm", ["install", "--frozen-lockfile"], dir, env)],
  ["typecheck", (dir) => run("pnpm", ["typecheck"], dir, env)],
  ["lint", (dir) => run("pnpm", ["lint"], dir, env)],
  ["test", (dir) => run("pnpm", ["test"], dir, env)],
  ["build", (dir) => run("pnpm", ["build"], dir, env)],
];

console.log(`Cloning ${branch} into ${cloneDir} with no deployment environment.\n`);

const cloneArgs = ["clone", "--single-branch"];
if (branch !== "HEAD") cloneArgs.push("--branch", branch);
cloneArgs.push(root, cloneDir);

if (!run("git", cloneArgs, root, process.env)) {
  console.error("FAIL  git clone");
  process.exit(1);
}

for (const [label, step] of steps) {
  const started = Date.now();
  if (!step(cloneDir)) {
    console.error(`\nFAIL  ${label} (clone kept at ${cloneDir})`);
    process.exit(1);
  }
  console.log(`PASS  ${label} (${((Date.now() - started) / 1000).toFixed(1)}s)\n`);
}

rmSync(cloneDir, { recursive: true, force: true });
console.log(`A fresh clone of ${branch} installs, checks and builds without a database or secrets.`);
