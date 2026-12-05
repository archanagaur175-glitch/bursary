# Bursary

Hyper-tailored scholarship discovery and application tracking.

> Status: Phase 0 (repository setup). The product UI and data pipeline arrive in later phases.

## Requirements

- Node.js >= 22
- pnpm 11.9.0 (pinned through `packageManager`)
- A PostgreSQL database with the `pg_trgm` and `vector` extensions.
  The development default is a free-tier Neon database. Docker users can run the optional
  `docker-compose.yml` instead.

## Setup

```bash
pnpm install
cp .env.example .env        # then fill in DATABASE_URL (never commit .env)
pnpm db:ping                # checks connectivity and required extensions
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Run the web app |
| `pnpm build` | Build the web app |
| `pnpm typecheck` | Type-check every workspace package |
| `pnpm lint` | ESLint |
| `pnpm test` | Vitest unit tests |
| `pnpm e2e` | Playwright end-to-end tests |
| `pnpm db:ping` | Verify database connectivity and extensions |
| `pnpm prepush:check` | Public-repo safety checklist (run before every push) |

## Layout

```
apps/web              Next.js App Router application
packages/schema       Shared Zod contracts and types
packages/db           Drizzle schema, migrations and seeds
packages/pipeline     Sourcing pipeline CLI
docs/project-state    Rules, plan, status and decisions
```

## Data and privacy

This repository is public. Tracked files must never contain local absolute paths, personal email
addresses, API keys or database connection strings. `pnpm prepush:check` enforces this.

## License

MIT — see `LICENSE`.
