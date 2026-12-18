# Bursary

[![CI](https://github.com/archanagaur175-glitch/bursary/actions/workflows/ci.yml/badge.svg)](https://github.com/archanagaur175-glitch/bursary/actions/workflows/ci.yml)

Hyper-tailored scholarship discovery and application tracking.

> Status: `v1.1.0` — all four phases are released and deployed. The live catalogue runs at
> [bursary-s0yy.onrender.com](https://bursary-s0yy.onrender.com) and the static landing page at
> [archanagaur175-glitch.github.io/bursary](https://archanagaur175-glitch.github.io/bursary/). The catalogue (77
> live awards), matching, tracker, alerts, the sourcing job and the deployment story are complete; a fork still
> has to provide its own database, origin, secret and optional mail credentials, described in
> [docs/deployment.md](docs/deployment.md).

## What this will be

Bursary is a scholarship discovery and application tracker built around three ideas:

- **Honest data.** Unknown is not failure. Every amount, deadline and eligibility claim is tied to a
  source that was actually checked.
- **Effort-aware discovery.** Awards are shown next to the work they require, so a full-ride with a
  portfolio is not ranked like a short form.
- **Applications that finish.** Saving a scholarship is the start; the tracker carries it through to
  submission and a decision.

## Requirements

- Node.js >= 22
- pnpm 11.9.0 (pinned through `packageManager`)
- PostgreSQL with the `pg_trgm` and `vector` extensions. The development default is a free-tier Neon
  database; Docker users can run the optional compose stack instead.

## Setup

```bash
pnpm install
```

Create `.env` from `.env.example` and set `DATABASE_URL`. Never commit `.env`.

- **Neon:** create a project, enable the `pg_trgm` and `vector` extensions in the SQL editor, then
  copy the pooled connection string (it includes `sslmode=require`).
- **Docker:** run `docker compose up -d db` and use the credentials defined in `docker-compose.yml`.

Verify the connection and extensions:

```bash
pnpm db:ping
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

The browser suite runs on Chromium and WebKit, so install both engines once:

```bash
pnpm exec playwright install chromium webkit
```

## Commands

| Command               | Purpose                                                  |
| --------------------- | -------------------------------------------------------- |
| `pnpm dev`            | Run the web app                                          |
| `pnpm build`          | Build the web app                                        |
| `pnpm typecheck`      | Type-check configs, tests and every workspace package    |
| `pnpm lint`           | ESLint                                                   |
| `pnpm test`           | Vitest unit tests                                        |
| `pnpm e2e`            | Playwright end-to-end tests                              |
| `pnpm check:contrast` | Audit every token pair against WCAG 2.2                  |
| `pnpm lighthouse`     | Build and check the Lighthouse budgets                   |
| `pnpm db:ping`        | Verify database connectivity and extensions              |
| `pnpm job:pipeline`   | Run the crawl, verification, write and rollover job      |
| `pnpm job:alerts`     | Deliver due reminders and weekly digests                 |
| `pnpm deploy:check`   | Check a deployment's environment without printing values |
| `pnpm prepush:check`  | Public-repo safety checklist (run before every push)     |

## Layout

```
apps/web              Next.js App Router application
packages/schema       Shared Zod contracts and types
packages/db           Drizzle schema, migrations and seeds
packages/pipeline     Sourcing pipeline CLI
site                  Static landing page published to GitHub Pages
docs/project-state    Rules, plan, status and decisions
docs/deployment.md    What a deployment needs and how to verify it
```

## Deployment

Bursary runs on any Node 22 host with a Postgres database that provides
`pg_trgm` and `vector`. The chosen deployment shape is a Render web service for
the app plus a static landing page on GitHub Pages:

- Live app: <https://bursary-s0yy.onrender.com>
- Landing page: <https://archanagaur175-glitch.github.io/bursary/>

The Render steps, the Pages workflow, the required variables, the scheduled-job secrets and the known limits
are all in [docs/deployment.md](docs/deployment.md).

## Quality gates

`pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` must pass before every commit. CI runs the
same gate against a `pgvector/pgvector:pg16` service and scans for secrets with gitleaks.

## Data and privacy

This repository is public. Tracked files must never contain local absolute paths, personal email
addresses, API keys or database connection strings. `pnpm prepush:check` enforces this, and commits
use the GitHub noreply identity.

## License

MIT — see `LICENSE`.
