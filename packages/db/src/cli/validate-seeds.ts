/**
 * Validate research drafts against live pages and emit a report.
 *
 * Drafts are untrusted. A record survives only if it parses, its source page
 * was fetched in this session, and every amount, deadline and eligibility claim
 * appears verbatim on that page. Robots.txt is honoured per host and requests
 * are spaced by at least one second.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { defaultSeedsDir } from "../seed/taxonomy.js";
import { fetchPage, fetchRobots, isPathAllowed, type RobotsRules } from "../seed/fetch.js";
import { htmlToText } from "../seed/html.js";
import { sanitizeSeedRecord, validateSeedRecord, type SeedRecordValidation } from "../seed/validate.js";

const LEVELS = ["hs", "ug", "pg", "phd"] as const;

interface DraftReport {
  level: string;
  slug: string | null;
  source_url: string | null;
  page: {
    robots: string;
    status: number | null;
    contentType: string | null;
    text_chars: number;
    error: string | null;
  };
  validation: SeedRecordValidation;
  nulled: string[];
  discarded_for: string[];
}

function fetchReasons(page: DraftReport["page"]): string[] {
  const reasons: string[] = [];
  if (page.error) reasons.push(`fetch failed: ${page.error}`);
  if (page.status !== null && (page.status < 200 || page.status >= 300)) {
    reasons.push(`http ${page.status}`);
  }
  if (page.status !== null && page.text_chars === 0) reasons.push("no html text");
  return reasons;
}

const robotsCache = new Map<string, RobotsRules>();

async function robotsFor(target: string): Promise<{ rules: RobotsRules; origin: string }> {
  const origin = new URL(target).origin;
  let rules = robotsCache.get(origin);
  if (!rules) {
    rules = await fetchRobots(origin);
    robotsCache.set(origin, rules);
  }
  return { rules, origin };
}

async function main(): Promise<void> {
  const reports: DraftReport[] = [];
  const promoted = [];

  for (const level of LEVELS) {
    const path = join(defaultSeedsDir, "research", `${level}.json`);
    const drafts = JSON.parse(await readFile(path, "utf8")) as unknown[];
    console.log(`${level}: ${drafts.length} drafts`);

    for (const draft of drafts) {
      const sourceUrl =
        draft && typeof draft === "object" && "source_url" in draft
          ? String(draft.source_url)
          : null;

      const page: DraftReport["page"] = {
        robots: "not checked",
        status: null,
        contentType: null,
        text_chars: 0,
        error: null,
      };

      let pageText = "";

      if (!sourceUrl) {
        page.error = "missing source_url";
      } else {
        const { rules } = await robotsFor(sourceUrl);
        const allowed = isPathAllowed(rules, new URL(sourceUrl).pathname + new URL(sourceUrl).search);
        page.robots = allowed
          ? rules.fetched
            ? "allowed"
            : `unavailable (${rules.notes})`
          : "disallowed";

        if (!allowed) {
          page.error = "robots.txt disallows this path";
        } else {
          const fetched = await fetchPage(sourceUrl, rules);
          page.status = fetched.status;
          page.contentType = fetched.contentType;
          page.error = fetched.error;
          pageText = fetched.body ? htmlToText(fetched.body) : "";
          page.text_chars = pageText.length;
        }
      }

      const validation = validateSeedRecord(draft, pageText);
      const sanitized = sanitizeSeedRecord(draft, pageText);
      const discarded_for = [...fetchReasons(page), ...sanitized.blockers];

      if (discarded_for.length === 0 && sanitized.record) {
        promoted.push({ ...sanitized.record, last_verified_at: new Date().toISOString().slice(0, 10) });
      }

      reports.push({
        level,
        slug: validation.slug,
        source_url: sourceUrl,
        page,
        validation,
        nulled: sanitized.nulled,
        discarded_for,
      });

      const mark = discarded_for.length === 0 ? "PASS" : "DROP";
      const nulledNote =
        sanitized.nulled.length > 0 ? ` [nulled ${sanitized.nulled.join(", ")}]` : "";
      console.log(
        `  ${mark} ${validation.slug ?? "(no slug)"} — ${discarded_for.join("; ") || "ok"}${nulledNote}`,
      );
    }
  }

  const reportsDir = join(defaultSeedsDir, "reports");
  await mkdir(reportsDir, { recursive: true });
  await writeFile(
    join(reportsDir, "seed-validation.json"),
    `${JSON.stringify({ checked_at: new Date().toISOString(), reports }, null, 2)}\n`,
  );

  const usable = reports.filter((report) => report.discarded_for.length === 0).length;
  console.log("");
  console.log(`usable ${usable} of ${reports.length}`);
  for (const level of LEVELS) {
    const rows = reports.filter((report) => report.level === level);
    const ok = rows.filter((report) => report.discarded_for.length === 0).length;
    console.log(`  ${level}: ${ok}/${rows.length}`);
  }

  if (promoted.length > 0) {
    await writeFile(
      join(defaultSeedsDir, "scholarships.json"),
      `${JSON.stringify(promoted, null, 2)}\n`,
    );
    console.log(`wrote ${promoted.length} promoted records to seeds/scholarships.json`);
  }
}

await main();
