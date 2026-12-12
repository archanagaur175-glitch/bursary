# STATUS (last updated: 2026-12-13T00:05:00Z)

## Active

- Phase: 3 — Matching, tracker, alerts | in progress on `phase/3-matching-tracker`, branched from `v0.2.0`
  after `CONTINUE: PHASE 3` (2026-12-12). Phase 2 stays released at tag `v0.2.0`.
- Current task: P3-T04 is done (save/apply flows, the applications API and the detail tracker control).
- Next Action (single concrete step): P3-T05 (Kanban tracker) — lay out the seven application stages as a
  board over the P3-T04 API, with keyboard drag-and-drop, tasks, notes and reminders.
- Resume Snapshot: `/matches` requires a session and ranks the live catalogue against the profile (D040).
  Detail surfaces read the session and render `ApplicationControl`: signed-out → a `/sign-in` link,
  signed-in → Save, a stage select and Remove. `src/applications/query.ts` is the only writer and every query
  filters `user_id`; `GET/POST /api/applications` and `PATCH/DELETE /api/applications/[id]` answer 401, 400
  and 404 for a row the caller does not own. Saving copies the provider's stated deadline once (D041).
  `e2e/auth.spec.ts` saves, moves a stage, reloads the full page, removes, and checks a signed-out 401;
  teardown deletes applications before profiles and users. No schema change in P3-T04.

## Completed (newest first)

- [x] P3-T04 save/apply flows and the applications API — one `applications` row per user and award, with
      `saved` as the bookmark stage, so `saved_scholarships` stays unused and there is one truth. A shared
      `application.ts` contract validates the save input, the stage patch and the row; `loadApplications`,
      `loadApplicationFor`, `saveApplication`, `updateApplicationStage` and `removeApplication` scope every
      statement by `user_id`. The API returns camelCase rows with `Cache-Control: no-store`; a row owned by
      someone else and a missing row both answer 404. `ApplicationControl` writes through that API and never
      claims a write that failed; the full page and drawer load the same state server-side

- [x] P3-T03 tri-state matcher and "why this matches" — eight weighted criteria where a stated level,
      citizenship, residency, GPA or age mismatch excludes, destination/field/need only lower the score, and
      unknown never does. `/matches` ranks the live catalogue, caps at 50 cards and explains every point (D040).

- [x] P3-T02 60-second onboarding — one `/sign-in` form, private `noindex` `/onboarding`, one
      `profileInputSchema` in form and action, and a self-cleaning `playwright-*@example.org` journey. Commit
      `ea30672`.

- [x] P3-T01 Better Auth wiring and the profile model — email + password on the shared pool, generated auth
      tables (`0001`, GPA widened by `0002` under CR-12), `loadProfile` and a full-replace `saveProfile`. Commit
      `f3dd917`.

- [x] P2-T01…T15 design system, filter engine and drawer — released as `v0.2.0` on 2026-12-12; per-task detail,
      commits and gate numbers are in the Phase 2 summary and `git log -- docs/project-state/STATUS.md` (64 files/455
      tests, 19/19 Playwright, CI `49000033384` green).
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

Tokens in `app/tokens.css` (15 audited pairs, both themes) with an inline no-FOUC theme script; self-hosted Inter
and Fraunces; class-only primitives and one motion store; a pure `buildPlan` with self-excluded facet counts where
the URL is the only filter state; the token-grammar palette on `Cmd/Ctrl+K`; award/effort meters with honest
unknowns; URL-owned sort/page size and canonical pagination; an intercepted drawer and full page sharing one
loader with a tri-state, evidence-folded checklist; native sheets at both sizes; per-record metadata, JSON-LD and
the OG card. Gate: typecheck, lint, 64 files/455 tests, contrast, build, 19/19 Playwright, axe on six surfaces,
Lighthouse budgets; commits `db2c9e2`…`bcab1f3`; tag `v0.2.0` on merge `9b7662b`.

Risks: the catalogue is still 22 rows (CR-10), so filters, virtualization and the OG card are proven on a small
set; `NEXT_PUBLIC_SITE_URL` is unset, so canonical and `og:url` fall back to `localhost:3000` until P4-T08;
Lighthouse performance ranged 0.91–0.98 across runs on one build (LCP 0.2 s, CLS 0); saved filters wait for
P3-T06. Blocked: nothing.

## Verification Log

Phase 3 P3-T04 tracker and applications API (2026-12-13):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **80 files, 562 tests** (20 new: 7 contract, 5 control, 2 stage labels, 5 Neon-guarded
  store, 1 detail integration).
- `pnpm build` → PASS — adds `ƒ /api/applications` and `ƒ /api/applications/[id]`; `/s/[slug]` and the drawer
  stay dynamic because both now read the session.
- `pnpm exec playwright test` → PASS — **23/23** in 35.3 s: a signed-out detail offers the sign-in prompt and
  the API answers 401; the account saves in the drawer, axe is clean, moves to `preparing`, reloads the full
  page with the stage selected, lists one row through `GET /api/applications`, removes it, and teardown left
  **0** users, **0** profiles and **0** applications (counted against Neon). One earlier parallel run hit a
  transient database outage on `/` ("Search is unavailable"); a serial run passed 12/12 and the full rerun
  23/23, so it was infrastructure, not a code failure.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.

Phase 3 P3-T03 matcher and the matches page (2026-12-12): typecheck, lint and contrast (4) PASS; `pnpm test`
76 files/542 tests (44 new); `pnpm build` adds `ƒ /matches`; Playwright 22/22 with axe on `/matches`; teardown
left 0 accounts and profile rows; prepush PASS (299 files).

Phase 3 P3-T02 onboarding (2026-12-12): typecheck, lint, contrast (4) PASS; 72 files/498 tests (25 new); build
adds `ƒ /onboarding` and `ƒ /sign-in`; Playwright 21/21 with 0 test users left; prepush PASS (272 files). The
suite moved from `127.0.0.1` to `localhost:3000` because Better Auth trusts exactly `siteUrl()`.

Phase 3 P3-T01 auth wiring (2026-12-12): typecheck, lint, build (adds `ƒ /api/auth/[...all]`) and `pnpm test`
PASS — 67 files/473 tests; migrations `0001`/`0002` applied; sign-up → get-session → sign-out → sign-in →
wrong-password 401 passed on `localhost:3000`, and the random user was deleted.

Phase 2 phase-end gate, merge and release (2026-12-12): typecheck, lint, contrast (4), build and
`pnpm prepush:check` PASS (258 files); `pnpm test` 64 files/455, green on four consecutive runs after the
six-round-trip latency benchmark was given a 30 s harness timeout while its 2000 ms assertion stayed unchanged;
Playwright 19/19; `lighthouse.mjs` exit 0 (`/` performance 0.91–0.97, detail 1/1/1/1, LCP 0.2 s, CLS 0).
Merged with `--no-ff` and tagged `v0.2.0` on `9b7662b`; CI `49000033384` green (`Verify` 1m28s, `Browser` 1m46s).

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
  requirement excludes, unknown never does, and every point is explained; D041 saving is the first tracker
  stage, the API is the only writer, and the deadline is copied once.

## Open Questions

- None blocking. `DATABASE_URL` is present in the user-owned `.env` and `pnpm db:ping` passes.
- Sources: all three approved 2026-12-07 with `approved_by` and `approved_at` in `sources.seed.yaml`.
- Seed dataset: 22 verified records against a plan target of 60. Remaining gaps are sites that block automated
  fetches (Oxford, Melbourne, Monash return HTTP 403), pages that state no `effort`, and pages with no stated
  level; they stay dropped rather than guessed (CR-10 option A).

## Change Requests (pending / approved / rejected)

- CR-13 (approved 2026-12-12) — pin `kysely@0.29.9` as a devDependency of `@bursary/db`, because `better-auth`
  pulls `kysely` and pnpm resolved two `drizzle-orm@0.45.4` copies whose private members were type-incompatible;
  the pin makes both packages resolve one copy (nothing new fetched; `kysely` was already in the lockfile).
- CR-12 (approved 2026-12-12) — widen `profiles.gpa`/`gpa_scale` from `integer` to `real`: applicants report
  3.5/4.0 while `scholarship_eligibility.min_gpa` is already `real`, and an integer would round the applicant's
  own number. `0002_thin_ezekiel.sql` widens the empty table losslessly.
- CR-11 (approved 2026-12-08) — pin `esbuild@0.28.2` as a root devDependency and replace `onlyBuiltDependencies`
  with `allowBuilds: {esbuild: true}`, because pnpm 11 ignores the legacy key and records the peer-provided copy
  without its platform binaries, breaking `install --frozen-lockfile`; the lockfile stayed limited to esbuild.
- CR-10 (approved, option A, 2026-12-06) — accept the honest Phase 1 seed baseline and grow it now; 22 records
  stand against the 60 target and the pipeline remains the growth path.
- CR-9 (approved, 2026-12-06) — `yaml@2.9.1` as a direct dependency of `@bursary/pipeline`; implemented.
- CR-1 … CR-8 — approved 2026-12-05; summaries in `DECISIONS.md`.
- Process note: bootstrap commits were made on `main` before `phase/0-setup` existed; no history was rewritten.

## Known Issues / Tech Debt

- Better Auth has a surface now (P3-T02), but email verification and password reset are off until P3-T06's mail
  transport, so a sign-up still does not prove ownership of the address. The profile action and the applications
  API read the session with `getSession()` and answer with a message or 401; `requireUser()` still has no caller.
- Better Auth trusts exactly `siteUrl()` (`http://localhost:3000` by default). A clone or deployment reached on
  any other origin — including `127.0.0.1` — must set `NEXT_PUBLIC_SITE_URL` before sign-in works; the e2e suite
  moved to `localhost:3000` for this reason.
- The onboarding form does not render language tests: a stored `languageTests` value is carried through a save,
  but there is no control to enter it yet. The matcher reads need from the single tri-state answer and ignores
  language tests entirely.
- `BETTER_AUTH_SECRET` lives only in the untracked `.env`. Without it Better Auth derives a per-process secret,
  so sessions end when the process restarts; a deployment must set it, and `BETTER_AUTH_URL`/`baseURL` follows
  `NEXT_PUBLIC_SITE_URL` (still localhost until P4-T08).
- `profiles.user_id` and `applications.user_id` are plain text columns with no foreign key to `user.id`:
  deleting an account leaves both behind. The e2e teardown deletes them explicitly; add the FKs (with a cleanup)
  before accounts can be closed by a user.
- The applications API has no CSRF token: writes rely on Better Auth's SameSite cookie and a JSON content type.
  P4-T05 must add an origin check or token and rate limits; until then a same-site page could attempt a write.
- A saved application keeps the deadline the provider stated when it was saved. A later rollover does not move
  it, so the tracker can show that snapshot beside a newer catalogue deadline; reconciling the two is a Phase 4
  decision, not a silent rewrite.
- `saved_scholarships` is unused: `applications.stage = 'saved'` is the save (D041). Drop the table in a future
  migration or give it a meaning that does not duplicate the tracker.
- `/s/[slug]` and the drawer now read the session and one application row per render, a second round-trip on
  top of the detail query. P4-T02 should measure it before the catalogue grows.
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
  `@lhci/cli@0.17.0` needs Node ≥22.19.0 (local 22.22.3; the engines floor is `>=22`), and its scores are one run
  on whatever machine executes them, so treat them as a trend. `.lighthouseci/` is git-ignored; Docker is absent,
  so compose is untested locally.
- pnpm 11 records a peer-provided package without its optional dependencies: `esbuild@0.28.2` (via
  `drizzle-kit → tsx`, and vite's optional peer) landed as an empty snapshot. The direct devDependency pin works
  around it; re-check a later pnpm release before unpinning, and keep `allowBuilds` in step with build scripts.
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
- `next/og`'s Satori build in Next 16.5 cannot parse a variable font (fontkit never reads `name`, so every
  `fvar` table throws); `src/fonts/static.ts` flattens each face to its default instance, so only the default
  weight is drawn. Drop the flattening when the renderer reads `fvar`.
- The OG card is rendered per request (no `Cache-Control` decided yet) and reads the database for every slug,
  including unknown ones. P4-T02 measures it; P4-T03 can cache once the sitemap defines missing-slug behaviour.
- The intercepted drawer needs JavaScript; without it a card title is an ordinary full-page link, the supported
  no-JS path. Metadata, JSON-LD and the OG card are served only by the full page, so the drawer adds no second
  record. Personal matching lives on `/matches` (P3-T03); the drawer still shows what the provider states.
- Filters on a phone need JavaScript: the rail is hidden below `lg` and the trigger opens a native dialog. The
  URL remains the source of truth, so a shared or hand-edited link still filters; only setting one needs JS.
- The inline theme bootstrap is a same-origin `<script>`; when P4-T05 adds a CSP it needs a nonce or hash, and a
  visitor with JavaScript disabled keeps the light theme even when their OS is dark.
- GitHub Actions v4 majors emit a Node 20 deprecation warning (non-fatal); gitleaks cannot scan a brand-new
  repository's first push.
- The `browser` CI job (migrate, seed, Chromium, Playwright, Lighthouse) adds a second Postgres service and a
  browser install to every push; its Lighthouse numbers come from the runner, not this machine.
- `apps/web/next.config.ts` turns off Next's agent-file generators (`agentRules`, `experimental.agentUpgrade`):
  `next dev` otherwise writes `apps/web/AGENTS.md` and rewrites `next-env.d.ts`, an untracked change per run.
- Country labels are raw ISO 3166 names, so facets read "Korea, Republic of" and "Netherlands, Kingdom of the".
  Prettifying them must happen in `scripts/generate-country-names.mjs` (or the seed), never at render time.

## Environment Notes

- Windows 11 (10.0.26300), Node v22.22.3, pnpm 11.9.0, git 2.54.0, gh 2.94.0.
- Next 16 requires `next typegen` before `tsc`. Dev database is Neon free-tier Postgres; `DATABASE_URL` comes from
  the environment or `.env`. CI runs the gate with `pgvector/pgvector:pg16` and gitleaks.

## Archive

The per-task text and output for Phases 0–1 and the earlier Phase 2 tasks live in
`git log -- docs/project-state/STATUS.md`; this index keeps each step's identity and numbers.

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
