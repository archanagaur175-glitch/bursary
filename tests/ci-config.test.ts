import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

interface WorkflowStep {
  run?: string;
  uses?: string;
}

interface WorkflowJob {
  steps?: WorkflowStep[];
}

interface Workflow {
  jobs?: Record<string, WorkflowJob>;
}

const root = join(import.meta.dirname, "..");
const workflowPath = join(root, ".github/workflows/ci.yml");
const workflowText = readFileSync(workflowPath, "utf8");
const workflow = parse(workflowText) as Workflow;

describe("CI workflow", () => {
  it("runs the full verification gate", () => {
    const commands =
      workflow.jobs?.ci?.steps?.flatMap((step) => (step.run ? [step.run] : [])) ?? [];

    expect(commands).toEqual(
      expect.arrayContaining([
        "pnpm install --frozen-lockfile",
        "pnpm typecheck",
        "pnpm lint",
        "pnpm check:contrast",
        "pnpm test",
        "pnpm build",
        "pnpm db:ping",
      ]),
    );
  });

  it("uses the pgvector service and scans for secrets", () => {
    expect(workflowText).toContain("pgvector/pgvector:pg16");
    expect(workflowText).toContain("gitleaks/gitleaks-action@v2");
  });
});
