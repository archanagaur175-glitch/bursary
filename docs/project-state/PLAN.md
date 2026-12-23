# Bursary — Approved Plan

Approved: 2026-12-05 (`APPROVED: PLAN`) with amendments CR-1 … CR-8 (see `DECISIONS.md`).

## Product scope (MVP)

1. Faceted filter engine with live facet counts, URL-synced state.
2. `Cmd/Ctrl+K` command palette with token grammar.
3. Effort-to-Reward badges: effort enum, effort pips, log-scale award meter.
4. Verified-status badges and deadline urgency.
5. 60-second reverse-matching onboarding with transparent "why".
6. Detail drawer via intercepting route `/s/[slug]`, tri-state eligibility with evidence.
7. Kanban tracker with checklist, notes, reminders.
8. Deadline reminders (email + in-app, 7/3/1 day) and ICS export.
9. Saved filters and email alert digests.
10. Automated sourcing pipeline with liveness, rollover and admin review queue.
11. Dark/light with no FOUC, responsive, WCAG 2.2 AA.

## Out of scope (V2 — do not build)

Provider claim portal · semantic/NL search · compare mode · essay vault · stackability planner ·
community stats · i18n · PWA/push · counselor views · public API · predatory-scholarship flagging.

## Phase 0 — Local state and repo setup

- [x] P0-T01 Create `AGENTS.md`, the four `docs/project-state/*` files and `opencode.json` instructions.
- [x] P0-T02 `git init`, MIT license, `.gitignore`, `.gitattributes`, `.env.example`, remote + repo-local identity.
- [x] P0-T03 pnpm workspace scaffold: root config, strict TS base, `apps/web` Next app, package stubs.
- [x] P0-T04 ESLint flat config, Prettier, Vitest smoke tests, Playwright config.
- [x] P0-T05 Postgres paths: optional `docker-compose.yml` (pgvector/pgvector:pg16) + `db:ping`; `.env` is user-owned.
      _(Implemented; `db:ping` now passes against Neon.)_
- [x] P0-T06 CI workflow (Postgres service, gitleaks) + YAML-parse test + pre-push safety check.
- [x] P0-T07 README, setup guide, verification sweep, tag `v0.0.0`.

## Phase 1 — Core schema, seed and sourcing pipeline

- [x] P1-T01 Zod contracts: enums, `ScholarshipFilter`, `ScholarshipExtraction`, eligibility.
- [x] P1-T02 Drizzle schema: all tables and indexes from the constitution.
- [x] P1-T03 Migrations with up/down reset.
- [x] P1-T04 Taxonomy seeds: ISO 3166, ISCED-F subset, ROR institution subset.
- P1-T05 Hand-verified scholarship seed dataset (60 target; only in-session fetched sources).
  _(22 records verified and loaded after the CR-10 growth pass; 60 target still open.)_
- [x] P1-T06 Pipeline CLI skeleton and `report`.
- [x] P1-T07 Source registry and `sources.seed.yaml`.
      _(Three approved sources registered; human sign-off recorded 2026-12-07 and all enabled.)_
- [x] P1-T08 Fetcher: robots, rate limits, conditional GET, content hashing.
- [x] P1-T09 Deterministic JSON-LD and RSS parsers.
- [x] P1-T10 Extractor interface, `MockExtractor`, evidence verifier.
- [x] P1-T11 Normalizers: currency, country, institution, discipline, dates, effort.
- [x] P1-T12 Dedupe: canonical URL, fingerprint, trigram, review queue.
- [x] P1-T13 Verification, confidence scoring, `verification_events`.
- [x] P1-T14 Rollover job and status machine with projected cycles.
- [x] P1-T15 Offline fixture end-to-end test; enable approved real sources only.
- [x] P1-T16 Merge and tag `v0.1.0`.

## Phase 2 — Design system, filter engine, drawer

- [x] P2-T01 Tokens, Tailwind mapping, contrast CI script.
- [x] P2-T02 No-FOUC theme script, cookie mirror, flash test.
- [x] P2-T03 Self-hosted fonts (`next/font/local`), type scale, paper grain.
- [x] P2-T04 UI primitives, focus ring, reduced-motion hook.
- [x] P2-T05 TopBar and theme toggle.
- [x] P2-T06 Server query builder with self-excluded facet counts + benchmark.
- [x] P2-T07 FilterRail, URL state, active filter bar, save-filter dialog.
- [x] P2-T08 Command palette and token parser.
- [x] P2-T09 Scholarship card, award meter, effort meter, badges, count ticker.
- [x] P2-T10 Virtualized results, header, empty states.
- [x] P2-T11 Detail drawer (intercepting route), eligibility checklist, source trust.
- [x] P2-T12 Responsive sheets and reduced-motion audit.
- [x] P2-T13 SSR scholarship pages, JSON-LD, OG.
- [x] P2-T14 Playwright e2e, axe, Lighthouse CI.
- [x] P2-T15 Merge and tag `v0.2.0`.

## Phase 3 — Matching, tracker, alerts

- [x] P3-T01 Better Auth wiring and profile model.
- [x] P3-T02 60-second onboarding.
- [x] P3-T03 Tri-state evaluator, ranker, weights, "why matched".
- [x] P3-T04 Save/apply flows and applications API.
- [x] P3-T05 Kanban tracker with keyboard DnD, checklist, notes, reminders, views.
- [x] P3-T06 Saved filters, alert digests, Resend interface, console transport.
- [x] P3-T07 Reminder job and ICS export.
- [x] P3-T08 Admin review queue.
- [x] P3-T09 Authorization and ownership tests.
- [x] P3-T10 Merge and tag `v0.3.0`.

## Phase 4 — Polish, testing, deployment

- [x] P4-T01 Motion polish and reduced-motion audit.
- [x] P4-T02 Performance to budgets.
- [x] P4-T03 SEO: sitemap, robots, canonicals, OG.
- [x] P4-T04 Error, empty and loading states everywhere.
- [x] P4-T05 Security: headers, CSP, rate limits, input validation, dependency audit.
- [x] P4-T06 GitHub Actions cron for crawl, verify, rollover, alerts.
- [x] P4-T07 Production dataset via the pipeline (sources pre-approved).
      _(CR-15 added the DAAD reader beside Edinburgh; live catalogue 77 awards: 22 seed + 34 Edinburgh + 21 DAAD.)_
- [x] P4-T08 Deployment config and docs.
      _(`pnpm deploy:check`, HSTS preload opt-in, `docs/deployment.md`, README.)_
- [x] P4-T09 Full e2e on Chromium + WebKit and fresh-clone test.
      _(78/78 across both engines; `pnpm check:fresh-clone`.)_
- [x] P4-T10 Final status and tag `v1.0.0`.
      _(Phase gate green; merged `--no-ff`, tag `v1.0.0`.)_

## CR-17 — Catalogue expansion to 2,000 live awards

- [x] Steps 1–7 complete (contracts, policy, `parse5` generic reader, review option B, crawl scale, US research
      and human sign-off); see `STATUS.md` for task detail.
- [x] Step 8 enablement — 15 signed-off US Wave 1 hosts configured and registered (2026-12-22).
- [ ] Step 8 live batches, review-queue resolution and global waves to ≥2,000 live awards.
      _(US Wave 1 done 2026-12-23: 108 US / 186 live total, review queue empty; remaining 1,814 need
      approved global-wave hosts. Global research delivered 2026-12-23 in `docs/cr-17-global-sources.md`;
      G-01…G-04 pending human sign-off, no global host enabled; excluded/deferred/blocked hosts stay
      disabled; a university/broader official-provider wave is needed to approach 2,000.)_
- [ ] Step 9 performance re-measure at 2,000+ rows and tune.
- [ ] Step 10 full gate, merge and tag.

## Definition of done (every phase)

`pnpm typecheck` · `pnpm lint` · `pnpm test` · `pnpm build` · phase-specific e2e / axe / budget checks ·
`STATUS.md` and `PLAN.md` updated · merged to `main` · tagged · pushed · STOP.
