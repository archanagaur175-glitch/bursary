# STATUS (last updated: 2026-12-06T11:32:07Z)

## Active

- Phase: 1 — Core schema, seed and sourcing pipeline | Gate state: **Phase 1 in progress**
- Current task: P1-T04 — taxonomy seeds (ISO 3166, ISCED-F, ROR subset).
- Next Action (single concrete step): fetch a real ISO 3166 dataset and write the country seed loader.
- Resume Snapshot: `main` is at `68b902b` (tag `v0.0.0`); work happens on `phase/1-schema-pipeline`.
  `pnpm db:ping` PASSES against Neon; `pnpm db:reset` applies 20 tables and 64 indexes.
  Seed research subagents failed with a free-usage limit; only `pg.json` (13 records) exists and is unvalidated.

## Completed (newest first)

- [x] P1-T02/T03 Drizzle schema and migrations — 20 tables, 64 indexes, reset verified on Neon — commit pending
- [x] P1-T01 Zod contracts in `packages/schema` — 20 tests pass, build + typecheck clean — commit `4bbf518`
- [x] P0-T07 README, setup guide, verification sweep, tag `v0.0.0` — see tag
- [x] P0-T06 CI, gitleaks and pre-push safety check — commit `ec8d70a`
- [x] P0-T05 Postgres paths and `db:ping` — commit `c573166`; `db:ping` BLOCKED (no `.env`)
- [x] P0-T04 ESLint, Prettier, Vitest and Playwright tooling — commit `0bfe777`
- [x] P0-T03 pnpm workspace scaffold — commit `e97c812`
- [x] P0-T02 repository init and public-repo safety scaffolding — commit `3cdd974`
- [x] P0-T01 state files and boot protocol — commit `d45e132`

## Verification Log

Phase 1 (2026-12-06):

- `pnpm db:ping` → PASS — PostgreSQL 18.7, `pg_trgm` and `vector` available (after the DNS fix).
- `pnpm install` → PASS — added `zod@4.6.7`, `drizzle-orm@0.45.4`, `drizzle-kit@0.31.11`, `postgres@4.2.0`.
- pnpm 11 build scripts → NOTE — approvals moved to `pnpm-workspace.yaml`; `esbuild` allowed there.
- `pnpm --filter @bursary/schema build` → PASS — `dist` with declarations.
- `pnpm --filter @bursary/schema typecheck` → PASS — strict, zero errors.
- `pnpm exec vitest run packages/schema` → PASS — 2 files, 20 tests.
- `pnpm exec eslint packages/schema` → PASS — zero findings.
- Installed API check → NOTE — Zod 4 needs `z.partialRecord` for enum-keyed evidence; Drizzle 0.45
  exposes `vector()` under `vector_extension` and index `.op()` for opclasses.
- `pnpm --filter @bursary/db typecheck` → PASS — 20-table schema, strict, zero errors.
- `pnpm --filter @bursary/db db:generate` → PASS — `migrations/0000_chemical_shiver_man.sql`.
- `pnpm db:reset` → PASS — public + drizzle schemas dropped and replayed on Neon.
- Schema probe → PASS — 20 tables, 64 indexes, `pg_trgm` + `vector` installed, insert/delete round-trip.
- `pnpm exec vitest run packages/db` → PASS — 3 tests (table names, amount types, auth id type).
- `pnpm exec eslint packages/db` → PASS — zero findings.

Phase 0 final sweep (2026-12-05):

- `pnpm install --frozen-lockfile` → PASS — all 5 workspace projects, up to date.
- `pnpm typecheck` → PASS — root tests/configs plus 4 packages, zero errors.
- `pnpm lint` → PASS — zero findings.
- `pnpm test` → PASS — Vitest 5.1.2, 2 files, 5 tests.
- `pnpm build` → PASS — Next.js 16.5.0 (Turbopack), `/` and `/_not-found` static.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 39 text files scanned.
- `pnpm db:ping` → BLOCKED — no `.env`; exits with "DATABASE_URL is not set", prints no value.
- `pnpm exec playwright test --list` → PASS — 1 test discovered; browsers not installed, execution deferred to Phase 2.
- CI workflow YAML parse test → PASS — gate commands, pgvector service and gitleaks action asserted.
- `docker -v` → BLOCKED — Docker absent; compose is an optional contributor path only.
- Repo-local identity → PASS — `227294265+archanagaur175-glitch@users.noreply.github.com`; global config untouched.
- CI run `47480384638` → FAIL (tooling) — every step passed through `Database extensions`; the gitleaks step built
  the range `d45e132^..bd093e6` for the repository's first push and the first commit has no parent. It scanned
  0 bytes and reported no leaks. A follow-up push supplies a valid range.
- CI rerun `47480555088` → PASS — install, typecheck, lint, 5 tests, build, live `db:ping` against
  `pgvector/pgvector:pg16`, and the gitleaks secret scan. This is the authoritative Phase 0 CI result.

## Decisions

- See `DECISIONS.md`. Highlights: D001 Better Auth, D006/D010 TypeScript 5.9.3 pin,
  D008 Neon dev database, D009 GitHub account, D010 Next 16.5.0 / React 19.3.1.

## Open Questions

- None blocking. `DATABASE_URL` is present in the user-owned `.env` and `pnpm db:ping` passes.
- Seed dataset: the four research subagents hit a free-usage limit. Only the postgraduate fragment
  (`packages/db/seeds/research/pg.json`, 13 records) exists. It is unvalidated and its evidence has not
  been re-checked against live pages in this session. The remaining levels will be researched in-session.

## Change Requests (pending / approved / rejected)

- CR-1 … CR-8 — approved 2026-12-05; summaries in `DECISIONS.md`.
- Process note: the bootstrap commits were made on `main` before `phase/0-setup` existed. No history
  was rewritten. Phase 1 onward follows `phase/<n>-<slug>` → merge → tag → push.

## Known Issues / Tech Debt

- Playwright browsers are not installed locally; only test discovery has run.
- Docker is not installed on the development machine; compose remains untested locally.
- GitHub Actions v4 majors emit a Node 20 deprecation warning (non-fatal); upgrade in a maintenance task.
- gitleaks-action cannot scan a brand-new repository's very first push; subsequent pushes scan normally.
- Subagent research output is untrusted input: every seed record must pass schema, evidence and URL
  liveness validation before it can be loaded.

## Environment Notes

- Windows 11 (10.0.26300), Node v22.22.3, pnpm 11.9.0, git 2.54.0, gh 2.94.0.
- Next 16 requires `next typegen` before `tsc`; the web typecheck script does this.
- Dev database: Neon free-tier Postgres; `DATABASE_URL` is read from the environment or `.env`.
- CI: `.github/workflows/ci.yml` runs the gate with `pgvector/pgvector:pg16` and gitleaks.
