import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

interface PackageManifest {
  name?: string;
  packageManager?: string;
  engines?: { node?: string };
}

const root = join(import.meta.dirname, "..");

function readJson(relativePath: string): PackageManifest {
  return JSON.parse(readFileSync(join(root, relativePath), "utf8")) as PackageManifest;
}

describe("workspace scaffold", () => {
  it("pins the package manager and minimum Node version", () => {
    const manifest = readJson("package.json");

    expect(manifest.packageManager).toBe("pnpm@11.9.0");
    expect(manifest.engines?.node).toBe(">=22");
  });

  it("declares every workspace package", () => {
    const names = [
      "apps/web/package.json",
      "packages/schema/package.json",
      "packages/db/package.json",
      "packages/pipeline/package.json",
    ].map((path) => readJson(path).name);

    expect(names).toEqual([
      "@bursary/web",
      "@bursary/schema",
      "@bursary/db",
      "@bursary/pipeline",
    ]);
  });

  it("keeps the workspace globs", () => {
    const workspace = readFileSync(join(root, "pnpm-workspace.yaml"), "utf8");

    expect(workspace).toContain("apps/*");
    expect(workspace).toContain("packages/*");
  });
});
