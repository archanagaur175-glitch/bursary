import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const failures = [];
const passes = [];

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

const tracked = git(["ls-files", "-z"]).split("\0").filter(Boolean);

const envFiles = tracked.filter(
  (file) => /(^|\/)\.env(\.|$)/.test(file) && !file.endsWith(".env.example"),
);

if (envFiles.length > 0) {
  failures.push(`tracked env files: ${envFiles.join(", ")}`);
} else {
  passes.push("no tracked .env files (except .env.example)");
}

const authors = [...new Set(git(["log", "--format=%ae"]).split("\n").filter(Boolean))];
const badAuthors = authors.filter((email) => !email.endsWith("@users.noreply.github.com"));

if (badAuthors.length > 0) {
  failures.push(`non-noreply commit emails: ${badAuthors.join(", ")}`);
} else {
  passes.push(`commit emails are noreply only (${authors.length} distinct)`);
}

// These two files intentionally contain the detection patterns and placeholders.
const allowed = new Set([".env.example", "scripts/prepush-check.mjs"]);

// The CI workflow uses this fixed, localhost-only credential for the service container.
// It is not a secret; redact it before scanning so any other connection string still fails.
const allowedLocalUrls = [/postgres:\/\/bursary:bursary@localhost:5432\/bursary/g];

const textFile = /\.(md|json|ya?ml|ts|tsx|mjs|js|css|txt|sql)$/i;

const checks = [
  ["local Windows absolute path", /[A-Za-z]:\\Users\\/i],
  ["Postgres connection string", /postgres(?:ql)?:\/\/[^\s"'<>]+@/i],
  ["GitHub token", /gh[pousr]_[A-Za-z0-9]{20,}/],
  ["API key", /sk-[A-Za-z0-9]{20,}/],
  ["AWS access key", /AKIA[0-9A-Z]{16}/],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["personal email", /[A-Za-z0-9._%+-]+@(?:gmail|googlemail|yahoo|outlook|hotmail)\./i],
];

let scanned = 0;
for (const file of tracked) {
  if (allowed.has(file) || !textFile.test(file)) continue;

  let content;
  try {
    content = readFileSync(file, "utf8");
  } catch {
    continue;
  }

  for (const pattern of allowedLocalUrls) {
    content = content.replace(pattern, "[allowed-local-url]");
  }

  scanned += 1;
  for (const [label, pattern] of checks) {
    if (pattern.test(content)) {
      failures.push(`${file}: ${label}`);
    }
  }
}

passes.push(`scanned ${scanned} tracked text files`);

for (const pass of passes) {
  console.log(`PASS  ${pass}`);
}
for (const failure of failures) {
  console.error(`FAIL  ${failure}`);
}

if (failures.length > 0) {
  console.error(`\n${failures.length} problem(s). Fix them before pushing.`);
  process.exit(1);
}

console.log("\nPre-push checklist passed.");
