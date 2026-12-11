import type { NextConfig } from "next";

/**
 * `next dev` otherwise writes its own `AGENTS.md` into `apps/web` and appends
 * upgrade reminders to tracked files on every run. This repository keeps its
 * agent instructions at the root, so both generators are turned off here.
 */
const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
