/**
 * Source registry loading.
 *
 * The registry is the committed YAML list of sources the pipeline may crawl.
 * It is validated with the shared `sourceRegistrySchema`, which refuses a source
 * that is enabled while its approval is still pending, so a crawl cannot start
 * before a human has signed off on robots.txt and the ToS findings.
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import {
  sourceRegistrySchema,
  type SourceDefinition,
  type SourceRegistry,
  type SourceTier,
} from "@bursary/schema";
import { parse } from "yaml";

/** Resolves to `packages/pipeline/sources.seed.yaml` from both `src` and `dist`. */
export const DEFAULT_REGISTRY_PATH = fileURLToPath(
  new URL("../sources.seed.yaml", import.meta.url),
);

export class SourceRegistryError extends Error {
  readonly issues: string[];

  constructor(message: string, issues: string[] = []) {
    super(issues.length > 0 ? `${message}: ${issues.join("; ")}` : message);
    this.name = "SourceRegistryError";
    this.issues = issues;
  }
}

/** Validate an already-parsed YAML document (or any unknown value). */
export function parseSourceRegistry(raw: unknown): SourceRegistry {
  const parsed = sourceRegistrySchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(
      (issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`,
    );
    throw new SourceRegistryError("Source registry failed validation", issues);
  }
  return parsed.data;
}

/** Read and validate a registry file. */
export async function loadSourceRegistry(path: string = DEFAULT_REGISTRY_PATH): Promise<SourceRegistry> {
  const text = await readFile(path, "utf8");
  let raw: unknown;
  try {
    raw = parse(text) as unknown;
  } catch (error) {
    throw new SourceRegistryError(
      `Source registry is not valid YAML: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return parseSourceRegistry(raw);
}

export interface RegistrySummary {
  total: number;
  enabled: number;
  pending: number;
  byTier: Record<SourceTier, number>;
  withRobotsFindings: number;
  withTosFindings: number;
}

function emptyTiers(): Record<SourceTier, number> {
  return { A: 0, B: 0, C: 0 };
}

/** Count the facts the CLI and the future crawl report need. */
export function summarizeRegistry(sources: readonly SourceDefinition[]): RegistrySummary {
  const summary: RegistrySummary = {
    total: sources.length,
    enabled: 0,
    pending: 0,
    byTier: emptyTiers(),
    withRobotsFindings: 0,
    withTosFindings: 0,
  };

  for (const source of sources) {
    if (source.enabled) summary.enabled += 1;
    if (source.approval_status === "pending") summary.pending += 1;
    summary.byTier[source.tier] += 1;
    if (source.robots_findings) summary.withRobotsFindings += 1;
    if (source.tos_findings) summary.withTosFindings += 1;
  }

  return summary;
}

function pad(value: string, width: number): string {
  return value.padEnd(width);
}

/** Render the registry as a compact table. Sorted by tier, then slug. */
export function formatRegistry(sources: readonly SourceDefinition[]): string {
  const summary = summarizeRegistry(sources);
  const rows = [...sources].sort(
    (a, b) => a.tier.localeCompare(b.tier) || a.slug.localeCompare(b.slug),
  );

  const headers = ["slug", "tier", "kind", "country", "enabled", "approval"];
  const widths = headers.map((header, index) =>
    Math.max(header.length, ...rows.map((row) => valueOf(row, index).length)),
  );

  const lines: string[] = [];
  lines.push(
    `Source registry: ${summary.total} sources (${summary.enabled} enabled, ${summary.pending} pending sign-off)`,
  );
  lines.push("");
  lines.push(headers.map((header, index) => pad(header, widths[index] ?? header.length)).join("  "));
  for (const row of rows) {
    lines.push(
      headers
        .map((_, index) => pad(valueOf(row, index), widths[index] ?? 0))
        .join("  "),
    );
  }
  lines.push("");
  lines.push(`robots.txt findings: ${summary.withRobotsFindings} of ${summary.total}`);
  lines.push(`ToS findings:        ${summary.withTosFindings} of ${summary.total}`);
  lines.push("");
  lines.push(
    summary.enabled === 0
      ? "No source is enabled. Enable one only after explicit sign-off on its findings."
      : `${summary.enabled} source(s) enabled. Confirm the sign-off is recorded in STATUS.md.`,
  );

  return lines.join("\n");
}

function valueOf(source: SourceDefinition, column: number): string {
  switch (column) {
    case 0:
      return source.slug;
    case 1:
      return source.tier;
    case 2:
      return source.kind;
    case 3:
      return source.country ?? "-";
    case 4:
      return source.enabled ? "yes" : "no";
    default:
      return source.approval_status;
  }
}
