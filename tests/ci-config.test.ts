import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";
import { parse } from "yaml";

interface WorkflowStep {
  run?: string;
  uses?: string;
}

interface WorkflowJob {
  env?: Record<string, string>;
  steps?: WorkflowStep[];
}

interface Workflow {
  jobs?: Record<string, WorkflowJob>;
}

const root = join(import.meta.dirname, "..");
const workflowPath = join(root, ".github/workflows/ci.yml");
const workflowText = readFileSync(workflowPath, "utf8");
const workflow = parse(workflowText) as Workflow;

const cronPath = join(root, ".github/workflows/cron.yml");
const cronText = readFileSync(cronPath, "utf8");
const cron = parse(cronText) as Workflow;

function commandsOf(job: WorkflowJob | undefined): string[] {
  return job?.steps?.flatMap((step) => (step.run ? [step.run] : [])) ?? [];
}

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

  it("installs both engines the browser gate runs", () => {
    const commands = commandsOf(workflow.jobs?.browser);

    expect(commands).toEqual(
      expect.arrayContaining([
        "pnpm exec playwright install --with-deps chromium webkit",
        "pnpm exec playwright test",
      ]),
    );
  });
});

describe("scheduled jobs workflow", () => {
  it("runs daily and can be dispatched by hand", () => {
    expect(cronText).toContain("schedule:");
    expect(cronText).toContain('cron: "17 5 * * *"');
    expect(cronText).toContain("workflow_dispatch:");
  });

  it("runs the pipeline and alerts jobs against the database secret", () => {
    const pipelineCommands = commandsOf(cron.jobs?.pipeline);
    expect(pipelineCommands).toEqual(
      expect.arrayContaining(["pnpm install --frozen-lockfile", "pnpm build:packages"]),
    );
    const jobCommand = pipelineCommands.find((command) => command.includes("start job"));
    expect(jobCommand).toContain("pnpm --filter @bursary/pipeline start job");
    expect(jobCommand).toContain("--shard");
    expect(jobCommand).toContain("--source");
    expect(jobCommand).toContain("--max-pages");
    expect(jobCommand).toContain("--max-depth");
    expect(commandsOf(cron.jobs?.alerts)).toEqual(
      expect.arrayContaining([
        "pnpm install --frozen-lockfile",
        "pnpm build:packages",
        "pnpm job:alerts",
      ]),
    );
    expect(cron.jobs?.pipeline?.env?.DATABASE_URL).toBe("${{ secrets.DATABASE_URL }}");
    expect(cron.jobs?.alerts?.env?.DATABASE_URL).toBe("${{ secrets.DATABASE_URL }}");
    expect(cron.jobs?.alerts?.env?.NEXT_PUBLIC_SITE_URL).toBe("${{ vars.NEXT_PUBLIC_SITE_URL }}");
    expect(cronText).not.toContain("postgres://");
  });
});
