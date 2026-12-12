# STATUS (last updated: 2026-12-12T23:40:00Z)

## Active

- Phase: 3 — Matching, tracker, alerts | in progress on `phase/3-matching-tracker`, branched from `v0.2.0`
  after `CONTINUE: PHASE 3` (2026-12-12). Phase 2 stays released at tag `v0.2.0`.
- Current task: P3-T03 is done (tri-state evaluator, ranker, weights, "why this matches").
- Next Action (single concrete step): P3-T04 (save/apply flows and applications API) — design the
  saved/planned/applied states and their ownership rules on top of the existing match and profile code.
- Resume Snapshot: `/matches` requires a session, is `noindex`, and shows an onboarding prompt for a blank
  profile and an outage panel when either read fails. `src/match/reasons.ts` holds one check per criterion and
  `evaluate.ts` tallies eight weights (level/citizenship 20, residency/GPA 10, age 5; study country 15,
  discipline/need 10) where unknown scores nothing and never excludes; `rank.ts` drops hard mismatches and
  orders by score, nearest deadline (unknown last), title and slug. `match-summary.tsx` renders the `Fit N/100`
  badge and a native `<details>` "Why this matches"; `ScholarshipCard` takes an optional `match`. Onboarding
  saves to `/matches`, the header has a static `Matches` link, and `e2e/auth.spec.ts` checks the signed-out
  redirect, axe on `/matches` and a real fit panel. No schema change in P3-T03.

## Completed (newest first)

- [x] P3-T03 tri-state matcher, ranker and "why this matches" — `evaluateMatch` compares the profile with
  `scholarship_eligibility` across eight criteria: level, citizenship, residency, GPA (as a fraction of each
  scale), age, study destination, field and need. Level, citizenship, residency, GPA and age are hard, so a
  stated mismatch rules an award out; destination, field and need only lower the score. Unknown earns no weight
  and never excludes, and the score is earned over applicable points. `loadMatchCandidates` reads every live
  award with its full eligibility row, `rankMatches` orders the survivors by score, nearest deadline, title and
  slug, and `/matches` renders at most 50 cards with an `Fit N/100` badge and a native `<details>` why panel;
  ruled-out awards are counted, never silently hidden

- [x] P3-T02 60-second onboarding — one `/sign-in` form creates an account or signs in, `/onboarding` is private
  and `noindex` with an outage panel rather than a blank form, and `profileInputSchema` validates in the form and
  again in `saveProfileAction`. The fields are level, age, citizenship, residence, the 11 ISCED-F fields, up to
  50 destinations, GPA and scale, and a tri-state need answer. The header gained a static `Account` link, and
  `e2e/auth.spec.ts` runs the journey with axe and a self-cleaning `playwright-*@example.org` account — commit
  `ea30672`

- [x] P3-T01 Better Auth wiring and the profile model — `better-auth@1.7.30` with its Drizzle adapter on the one
  shared `serverDatabase()` pool, email + password only, lazy instance, `nextCookies` last. The four auth tables
  were generated into `packages/db/src/schema/auth.ts`; `0001` created them and `0002` widened the profile GPA
  to `real` under CR-12. `profileInputSchema`/`profileSchema`, `loadProfile` and a full-replace `saveProfile`
  complete the model — commit `f3dd917`

- [x] P2-T01…T15 design system, filter engine and drawer — released as `v0.2.0` on 2026-12-12. The per-task
  detail, commits and gate numbers are in the Phase 2 summary below and
  `git log -- docs/project-state/STATUS.md`; the gate ran 64 files/455 tests and 19/19 Playwright, and CI
  `49000033384` was green on `main`.
- [x] CI fix (CR-11) — pnpm 11 moved build approvals to `allowBuilds` and records the peer-provided
  `esbuild@0.28.2` without its platform binaries, so the package is pinned; released as `v0.1.1`.
- [x] P0 — repository, tooling, CI, README and tag `v0.0.0` — details in `## Archive`

## Phase 1 summary (archived)

20 Zod contracts, 20 tables/64 indexes on Neon with `pg_trgm` + `vector`, the 249-country/11-field/8-institution
taxonomy, 22 evidence-audited scholarships (159 evidence rows from 33 drafts), a polite fetcher, JSON-LD/RSS
parsers, `MockExtractor` + the verifier (CR-5), 38 normaliser and 20 dedupe tests, the 60/40 confidence
verifier, rollover that never rewrites a stated deadline, and the offline end-to-end chain. Gate: typecheck,
lint, 32 files/212 tests, build, `db:ping`. Commits `4bbf518`…`a5651f2`, tag `v0.1.0` (released `v0.1.1` after
CR-11); the full table is in `git log -- docs/project-state/STATUS.md`.

## Phase 2 summary

Tokens in `app/tokens.css` (15 audited pairs, both themes) with an inline no-FOUC theme script; Inter and
Fraunces self-hosted; class-only primitives and one motion store; a pure `buildPlan` with self-excluded facet
counts where the URL is the only filter state; the token-grammar palette on `Cmd/Ctrl+K`; award and effort
meters with honest unknowns; URL-owned sort/page size and canonical pagination; an intercepted drawer and full
page sharing one loader with a tri-state, evidence-folded checklist; native sheets at both sizes; per-record
metadata, JSON-LD and OG card. Gate: typecheck, lint, 64 files/455 tests, contrast, build, 19/19 Playwright,
axe on six surfaces, Lighthouse budgets; feature commits `db2c9e2`…`bcab1f3`; tag `v0.2.0` on merge `9b7662b`.

Risks: the catalogue is still 22 rows (CR-10), so the filters, the virtualization and the OG card are proven on a
small set; `NEXT_PUBLIC_SITE_URL` is unset, so canonical and `og:url` fall back to `localhost:3000` until P4-T08;
the `browser` CI job ran green on its first real run (run `49000033384`, 1m46s); Lighthouse scores are one sample
each and performance ranged 0.91–0.98 across runs on the same build (Speed Index is the noisy metric; LCP stayed
0.2 s, CLS 0). Saved filters do not persist yet (P3-T06). Blocked: nothing.

## Verification Log

Phase 3 P3-T03 matcher and the matches page (2026-12-12):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4, no new pair).
- `pnpm test` → PASS — **76 files, 542 tests** (44 new: 29 evaluator cases, 5 ranker, 3 Neon-guarded query,
  6 summary, 1 card integration).
- `pnpm build` → PASS — adds `ƒ /matches`; `/`, the drawer, detail, auth and onboarding routes unchanged.
- `pnpm exec playwright test` → PASS — **22/22** in 20.1 s on `http://localhost:3000`: saving a profile lands on
  `/matches` with a fit badge and a why panel, axe is clean there, and onboarding shows "See your matches". The
  first run failed axe on a repeated `Personal fit` landmark, fixed by using a plain container; teardown left
  **0** accounts and **0** profile rows (counted directly against Neon).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 299 tracked text files.

Phase 3 P3-T02 onboarding (2026-12-12):

- typecheck, lint, contrast (4) PASS; `pnpm test` 72 files/498 tests (25 new); `pnpm build` adds
  `ƒ /onboarding` and `ƒ /sign-in`; `pnpm exec playwright test` 21/21 with axe on both pages and 0 test users
  left; `pnpm prepush:check` PASS (272 files). Two browser-run defects: Better Auth trusts exactly `siteUrl()`,
  so the suite moved from `127.0.0.1` to `localhost:3000`, and a radio locator needed an exact-name match.

Phase 3 P3-T01 auth wiring and the profile model (2026-12-12):

- typecheck, lint, build (adds `ƒ /api/auth/[...all]`) and `pnpm test` PASS — 67 files/473 tests. `pnpm
  db:migrate` applied `0001` (four auth tables) and `0002` (real GPA); an HTTP pass ran sign-up → get-session →
  sign-out → sign-in → wrong password 401 on `localhost:3000` and deleted its random user.

Phase 2 phase-end gate, merge and release (2026-12-12):

- `pnpm typecheck` PASS; `pnpm lint` exit 0; `pnpm check:contrast` PASS (4); `pnpm test` PASS — 64 files/455
  tests, green on four consecutive runs after the latency benchmark (six Neon round-trips) was given an explicit
  30 s harness timeout while its 2000 ms assertion stayed unchanged; `pnpm build` PASS; `pnpm exec playwright
  test` 19/19; `node scripts/lighthouse.mjs` exit 0 with `/` performance 0.91–0.97 across two runs and the detail
  page 1/1/1/1 (LCP 0.2 s, CLS 0); `pnpm prepush:check` PASS (258 tracked text files).
- Merge `phase/2-design-system` into `main` with `--no-ff` and annotated tag `v0.2.0` on merge `9b7662b`; CI
  `49000033384` green (`Verify` 1m28s, `Browser` 1m46s). Per-task numbers are in the task commits and the
  Phase 2 summary above.

## Decisions

- See `DECISIONS.md`. Highlights: D001 Better Auth, D002 pnpm workspaces, D003 compiled pipeline,
  D004 seed honesty, D008 Neon dev DB, D009 GitHub account, D010 pinned Next/React/TypeScript.
- Phase 1 additions: D011 taxonomy seeds, D012 null unproven claims, D013 effort from the page only,
  D014 local crawl state, D015 deterministic parsers, D016 verifier boundary, D017 reference-driven normalisers,
  D018 review-band dedupe, D019 confidence formula, D020 projection is not a stated deadline, D021 offline chain.
- Phase 2 additions: D023 tokens in CSS, D024 inline theme script, D025 self-hosted faces and SVG grain,
  D026 class-only primitives and one motion store, D027 shell in the root layout, D028 pure plan with facet
  self-exclusion, D029 URL is the filter state, D030 palette grammar, D031 meters visualise/labels state,
  D032 display choices in the URL with CSS virtualization, D033 drawer and full page share one loader,
  D034 native sheets at both sizes with opt-in motion, D035 metadata, JSON-LD and the OG card derive from the
  record, D036 the browser gate and its error-level budgets, D037 committed country labels.
- Phase 3 additions: D038 Better Auth on our own Postgres, a CLI-generated schema and an instance created on
  first request; D039 one shared profile contract for form and action, private noindex onboarding, and a
  self-cleaning e2e account on the trusted origin; D040 a tri-state weighted match where a stated hard
  requirement excludes, unknown never does, and every point is explained.

## Open Questions

- None blocking. `DATABASE_URL` is present in the user-owned `.env` and `pnpm db:ping` passes.
- Sources: all three approved 2026-12-07 with `approved_by` and `approved_at` in `sources.seed.yaml`.
- Seed dataset: 22 verified records against a plan target of 60. Remaining gaps are sites that block automated
  fetches (Oxford, Melbourne, Monash return HTTP 403), pages that state no `effort`, and pages with no stated
  level; they stay dropped rather than guessed (CR-10 option A).

## Change Requests (pending / approved / rejected)

- CR-13 (approved 2026-12-12) — pin `kysely@0.29.9` as a devDependency of `@bursary/db`. `better-auth` pulls
  `kysely`, so pnpm resolved two `drizzle-orm@0.45.4` copies (with and without the optional `kysely` peer);
  their private class members made them type-incompatible and nine `search/query.ts` calls failed. The pin
  makes both workspace packages resolve the same copy; nothing new is fetched because `kysely` was already in
  the lockfile, and `pnpm typecheck` is green.
- CR-12 (approved 2026-12-12) — change `profiles.gpa` and `profiles.gpa_scale` from `integer` to `real`.
  Applicants report 3.5/4.0, while `scholarship_eligibility.min_gpa` is already `real`; an integer profile would
  round the applicant's own number before P3-T03 compares it. `0002_thin_ezekiel.sql` widens the empty table;
  the change is lossless.
- CR-11 (approved 2026-12-08) — pin `esbuild@0.28.2` as a root devDependency and replace
  `onlyBuiltDependencies` with `allowBuilds: {esbuild: true}` in `pnpm-workspace.yaml`, because pnpm 11 ignores
  the legacy key and records the peer-provided esbuild copy without its platform binaries, which breaks
  `pnpm install --frozen-lockfile` on every fresh checkout; implemented with the lockfile limited to the esbuild
  graph (no other version drift).
- CR-10 (approved, option A, 2026-12-06) — accept the honest Phase 1 seed baseline and grow it now; 22 records
  stand against the 60 target and the pipeline remains the growth path.
- CR-9 (approved, 2026-12-06) — `yaml@2.9.1` as a direct dependency of `@bursary/pipeline`; implemented.
- CR-1 … CR-8 — approved 2026-12-05; summaries in `DECISIONS.md`.
- Process note: bootstrap commits were made on `main` before `phase/0-setup` existed; no history was rewritten.

## Known Issues / Tech Debt

- Better Auth has a surface now (P3-T02), but email verification and password reset are off until P3-T06's mail
  transport, so a sign-up still does not prove ownership of the address. Nothing calls `requireUser()` yet; the
  server action reads the session and returns a message rather than a 401 response.
- Better Auth trusts exactly `siteUrl()` (`http://localhost:3000` by default). A clone or deployment reached on
  any other origin — including `127.0.0.1` — must set `NEXT_PUBLIC_SITE_URL` before sign-in works; the e2e suite
  moved to `localhost:3000` for this reason.
- The onboarding form does not render language tests: a stored `languageTests` value is carried through a save,
  but there is no control to enter it yet. The matcher reads need from the single tri-state answer and ignores
  language tests entirely.
- `BETTER_AUTH_SECRET` lives only in the untracked `.env`. Without it Better Auth derives a per-process secret,
  so sessions end when the process restarts; a deployment must set it, and `BETTER_AUTH_URL`/`baseURL` follows
  `NEXT_PUBLIC_SITE_URL` (still localhost until P4-T08).
- `profiles.user_id` is a plain text column with no foreign key to `user.id`: deleting an account leaves its
  profile row behind. The e2e teardown deletes the profile explicitly; add the FK (with a cleanup) before
  accounts can be closed by a user.
- `/matches` scores every live award in process and shows the best 50. That is fine at 22 rows, but P4-T02 must
  measure it before the catalogue grows; a hard mismatch removes an award, while a soft preference only moves it
  down.
- No committed award names a field in `eligibility.disciplines`, so the field-of-study criterion is `unknown` for
  every current row and the profile's field choices change no score yet. The criterion stays because the pipeline
  can populate it; the seed is the gap.
- The matcher reads level, citizenship, residency, GPA, age, destination, field and need. It ignores
  `institutions`, `tags_required`/`tags_any`, `language` and the applicant's language tests, because the profile
  has no institution or tag field and the award's `language` list names languages, not scores.
- The dataset is 22 against the 60 target; growth depends on new in-session verified fetches.
- The only extractor is `MockExtractor` (CR-5), so the offline chain proves wiring, not extraction quality.
- Verification events, review items, cycles and crawl state are built and validated but not persisted; the
  scheduled crawl and database writes land with the Phase 4 cron task.
- The approved entry pages carry no scholarship JSON-LD; real discovery needs the link-following extractor or
  the DAAD data file before a scheduled crawl.
- EACEA sends no validators and Edinburgh answers `200` despite `If-None-Match`; hashing still detects change.
- robots.txt parsing and claim checks exist twice (`packages/db/src/seed/*` and `packages/pipeline/src/*`);
  consolidate when the one-off seed scripts retire.
- Normaliser choices a page can contradict: bare `$` is USD, bare `¥` is JPY, ambiguous numeric dates are
  day-first, and the country short-form list is small. Genuinely ambiguous input returns null.
- Dedupe trigrams approximate `pg_trgm`; thresholds (`0.9` duplicate, `0.55` review) are provisional.
- The e2e and Lighthouse suites need a built app and a migrated, seeded database (`/` filters real rows); they
  start their own `next start` and fail honestly when the catalogue is empty or the database is unreachable.
  `@lhci/cli@0.17.0` requires Node ≥22.19.0 (local 22.22.3; the engines floor is `>=22`), and its scores are a
  single run on whatever machine executes them, so treat the numbers as a trend rather than a guarantee.
  `.lighthouseci/` reports are git-ignored. Docker is absent, so compose is untested locally.
- pnpm 11 records a peer-provided package without its optional dependencies: `esbuild@0.28.2` (via
  `drizzle-kit → tsx`, and vite's optional peer) landed in the lockfile as an empty snapshot. The direct
  devDependency pin works around it; re-check whether a later pnpm release fixes the resolution before
  unpinning, and keep `allowBuilds` in step with new build-script packages.
- CSS virtualization is progressive enhancement: a browser without `content-visibility` renders every row, and
  the current 48-row maximum makes the saving modest until the catalogue grows. P4-T02 measures the real cost.
- A seed deadline that has already passed can sit beside its stored `Open now` status on the same card until
  rollover cycles are persisted (Phase 4). The two facts come from different columns; the card shows both rather
  than deriving one from the other or overwriting either.
- Saved filters are not persisted: the rail's dialog says so and copies the link instead; persistence lands with
  accounts and alerts in P3-T06.
- Canonical links, `og:url` and the JSON-LD `url` come from `NEXT_PUBLIC_SITE_URL`; unset, they fall back to
  `http://localhost:3000` (honest for local builds, wrong for a public deployment). The deployment task P4-T08 must
  set it, and `pnpm build` inlines it, so changing it needs a rebuild rather than a restart.
- `next/og`'s Satori build in Next 16.5 cannot parse a variable font: its fontkit never populates `font.names`, so
  every `fvar` table throws. The card route therefore flattens each committed face to its default instance
  (`src/fonts/static.ts`), which draws the default weight only. Once the renderer reads `fvar` correctly, the
  flattening step can be dropped and the weights requested directly.
- The OG card is rendered per request (no `Cache-Control` decided yet) and reads the database for every slug,
  including unknown ones. P4-T02 measures it and P4-T03 can add caching headers once the sitemap defines the
  noindex/404 behaviour for missing slugs.
- The intercepted drawer needs JavaScript; without it a card title is an ordinary full-page link, which is the
  supported no-JS path. Per-scholarship metadata, JSON-LD and the OG card are served only by the full page, so the
  drawer adds no second record. Personal matching now lives on `/matches` (P3-T03); the drawer checklist
  deliberately still shows what the provider states, not a verdict about the reader.
- Filters on a phone need JavaScript: the rail is hidden below `lg` and the trigger opens a native dialog. The
  URL remains the source of truth, so a shared or hand-edited link still filters correctly; only setting a
  filter on a narrow screen without JS is unavailable.
- The inline theme bootstrap is a same-origin `<script>`; when P4-T05 adds a CSP it needs a nonce or hash, and a
  visitor with JavaScript disabled keeps the light theme even when their OS is dark.
- GitHub Actions v4 majors emit a Node 20 deprecation warning (non-fatal); gitleaks cannot scan a brand-new
  repository's first push.
- The `browser` CI job (migrate, seed, Chromium, Playwright, Lighthouse) first ran green on `main` in run
  `49000033384` (1m46s) after `v0.2.0`; it adds a second full Postgres service and a browser install to every
  push and pull request, and its Lighthouse numbers come from the runner, not this machine.
- `apps/web/next.config.ts` turns off Next's agent-file generators (`agentRules`, `experimental.agentUpgrade`):
  `next dev` otherwise writes `apps/web/AGENTS.md` and rewrites `next-env.d.ts` to the `.next/dev` route types,
  which would be an untracked change after every dev run. Turn them back on only if the duplication is wanted.
- Country labels are raw ISO 3166 names, so facets and detail pages read "Korea, Republic of" and
  "Netherlands, Kingdom of the". Prettifying them is a copy decision that must happen in
  `scripts/generate-country-names.mjs` (or the seed), never at render time, or the map and the seed diverge.

## Environment Notes

- Windows 11 (10.0.26300), Node v22.22.3, pnpm 11.9.0, git 2.54.0, gh 2.94.0.
- Next 16 requires `next typegen` before `tsc`; the web typecheck script does this.
- Dev database: Neon free-tier Postgres; `DATABASE_URL` is read from the environment or `.env`.
- CI: `.github/workflows/ci.yml` runs the gate with `pgvector/pgvector:pg16` and gitleaks.

## Archive

The per-task text and per-command output for Phases 0–1 and the earlier Phase 2 tasks live in
`git log -- docs/project-state/STATUS.md`; this index keeps the identity of each step and the numbers the
phase summary above does not already carry.

Phase 0 (2026-12-05, tag `v0.0.0`): P0-T01 state files `d45e132` · P0-T02 repo, licence and public-repo safety
`3cdd974` · P0-T03 pnpm workspace `e97c812` · P0-T04 ESLint/Prettier/Vitest/Playwright `0bfe777` · P0-T05
Postgres paths and `db:ping` `c573166` · P0-T06 CI, gitleaks and `prepush:check` `ec8d70a` · P0-T07 README and
sweep. Final sweep: install, typecheck, lint, 5 tests, build and `playwright --list` passed; Docker was absent
and `.env` did not exist yet; CI `47480555088` was the authoritative green run after the first-push gitleaks
tooling failure in `47480384638`.

Phase 1 (2026-12-06…08, tag `v0.1.0`, released as `v0.1.1` after CR-11): P1-T01 Zod contracts `4bbf518` ·
P1-T02/T03 schema and migrations `4a94196` · P1-T04 taxonomy `d5d18dc` · P1-T05a validation `bd96d33` ·
P1-T05b growth `3b52758` · P1-T06 CLI and report `3e43917` · P1-T07 sources `d73b50d` · P1-T08 fetcher
`1608580` · P1-T09 parsers `df8db55` · P1-T10 extractor and verifier `9ebdf6d` · P1-T11 normalisers
`8e0d0cd` · P1-T12 dedupe `72bc534` · P1-T13 verification `79c322d` · P1-T14 rollover `3888b02` · P1-T15
offline e2e `a5651f2` · P1-T16 gate. Notable readings: live crawls hashed `ba0861…` (EACEA), `e1ce42…`
(DAAD, 2 s delay) and `9875f4…` (Edinburgh); the 33-draft audit promoted 22 and dropped 11 (6 state no
`effort`, 3 return HTTP 403, 2 state no level); rollover at `--today 2027-06-30` projected 4 records and
8 cycles without rewriting a stated deadline; the verifier returned `verified`/0.800, `extracted`/0.500 and
`rejected` on the three fixture passes.

Phase 2 P2-T01…T05 (2026-12-09): tokens and contrast audit `db2c9e2` (15 pairs in both themes, 4 tests) · theme
bootstrap `559df9f` (10 script tests, the script before `<main>` in the build) · self-hosted fonts and grain
`6b66674` (Inter 857 kB, Fraunces 352 kB, both fingerprinted) · UI primitives `6d38115` (13 tests) · shell and
theme toggle `90a3f29` (6 tests, 267 tests at the time). Their browser and stylesheet checks are recorded in
the task commits.
