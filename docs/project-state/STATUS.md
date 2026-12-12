# STATUS (last updated: 2026-12-12T17:05:00Z)

## Active

- Phase: 2 — Design system, filter engine, drawer | **complete, merged to `main` and tagged `v0.2.0`**; the
  gate ran 2026-12-11 and the merge, tag and CI run landed 2026-12-12. Gate state: `CONTINUE: PHASE 2`
  (2026-12-09) is spent; Phase 3 needs `CONTINUE: PHASE 3`.
- Current task: P2-T15 is done (phase-end gate, merge and release).
- Next Action (single concrete step): stop. On `CONTINUE: PHASE 3`, start P3-T01 (Better Auth wiring and the
  profile model) from tag `v0.2.0`.
- Resume Snapshot: `apps/web/app/page.tsx` is the server-rendered Discover surface: it parses the query string
  through `src/search/url.ts`, runs `searchScholarships` from `src/search/query.ts`, keeps `FilterRail` in a
  sticky `hidden lg:block` column, and on narrow screens offers `FilterSheet` (a `lg:hidden` trigger opening a
  native dialog that holds the same rail with `sheet-` prefixed IDs). It also renders `ActiveFilterBar`,
  `ResultsHeader` (count ticker plus `ResultControls` for sort/page size), one `ScholarshipCard` per row in a
  `result-row` list item, `Pagination`, and `EmptyResults` / `ResultsUnavailable` for zero rows. Filters live
  only in the URL (D029); sort and page size are display choices that survive "clear all". Each card title links
  to `/s/[slug]`; a client-side visit renders `app/@drawer/(.)s/[slug]` in a native `<dialog>` (`DrawerShell`,
  bottom sheet on phones, right panel from `sm`), while a direct visit or refresh renders
  `app/s/[slug]/page.tsx`. Both use `loadScholarshipDetail` and `ScholarshipDetail`, so drawer and page cannot
  disagree; the checklist is tri-state and folds its verbatim evidence. Dialog entry motion is declared only
  under `prefers-reduced-motion: no-preference` (D034). Only the full page calls `generateMetadata` (from the
  same cached loader) and embeds the JSON-LD; `app/s/[slug]/opengraph-image.tsx` renders the card. The palette is
  mounted in `app/layout.tsx` (grammar in `src/search/tokens.ts`). `src/theme/`, `src/fonts/` and `src/ui/` carry
  the design system and shell from P2-T01…T05. The `/`, `/s/[slug]`, `/(.)s/[slug]` and
  `/s/[slug]/opengraph-image` routes are dynamic (`ƒ`) and were verified against Neon. Phase 1 remains at tag
  `v0.1.1`; Phase 2 is `v0.2.0`. `e2e/` holds the 19-check Playwright suite (shell, discover, accessibility/axe,
  metadata); `lighthouserc.cjs` carries the budgets and `scripts/lighthouse.mjs` runs it with Playwright's
  Chromium. Both need a built app and a migrated, seeded database, so `pnpm e2e` and `pnpm lighthouse` build first
  and `playwright.config.ts` starts `next start` on `127.0.0.1:3000`.

## Completed (newest first)

- [x] P2-T15 Phase-end gate, merge and tag `v0.2.0` — the full definition-of-done gate re-ran green on the
  final tree: `pnpm typecheck`, `pnpm lint` (exit 0), `pnpm test` (64 files, 455 tests), `pnpm check:contrast`
  (4), `pnpm build` (`/`, `/(.)s/[slug]`, `/s/[slug]`, `/s/[slug]/opengraph-image` dynamic; `/icon.svg` static),
  `pnpm exec playwright test` (19/19), `node scripts/lighthouse.mjs` (exit 0, no failed assertions) and
  `pnpm prepush:check`. The gate caught one real defect: the P2-T06 latency benchmark — six round-trips to the
  hosted database — exceeded vitest's default 5 s test timeout in one of five full-suite runs, so it now carries
  an explicit 30 s timeout while its 2000 ms average assertion is unchanged. `phase/2-design-system` merged to
  `main` (no fast-forward) on 2026-12-12 and tagged `v0.2.0` — commits `febc805`, `417726a`, `bcab1f3` plus this
  state commit

- [x] P2-T14 Playwright e2e, axe and Lighthouse CI — `e2e/` drives the production build (`pnpm e2e` builds
  first) across the shell, catalogue, chips, pagination, palette, drawer, empty states, theme reload and
  metadata, with `e2e/a11y.ts` auditing six surfaces and `lighthouserc.cjs` holding the budgets; a CI `browser`
  job migrates and seeds Postgres before both. Four defects found and fixed (D036, D037) — commit `febc805`.

- [x] P2-T13 Per-scholarship metadata, JSON-LD and OG card — `src/site.ts` reads `NEXT_PUBLIC_SITE_URL`
  (origin only, localhost fallback, malformed value ignored); `metadata.ts`, `json-ld.ts` and `og.ts` derive the
  head, the one `MonetaryGrant` record and the card copy from the same `cache`d loader the page body uses, and
  `src/fonts/static.ts` flattens each face because this Satori build cannot parse a variable font. 30 new tests,
  33 browser checks, one real `formatAmountRange` defect fixed — commit `d7bfb53`, D035.

- [x] P2-T06…T12 (search, rail, palette, cards, results, drawer, sheets) — each task has its own commit and its
  numbers are in the Verification Log below; the areas are summarised in the Phase 2 summary table. The design
  that binds them: filters live only in the URL (D029), the plan is pure with self-excluded facet counts (D028),
  display choices ride the URL without joining "clear all" (D032), drawer and page share one loader (D033), and
  sheets are native dialogs whose motion is opt-in (D034). Commits `66e8de5`, `bcab51e`, `1a8aafa`, `35614de`,
  `0651a0d`, `73511bb`, `94b4363`

- [x] CI fix (CR-11) — `pnpm install --frozen-lockfile` failed on a fresh checkout: pnpm 11.9.0 no longer reads
  `onlyBuiltDependencies` (build approvals moved to `allowBuilds`), and it recorded vite's optional peer
  `esbuild@0.28.2` as an empty lockfile snapshot, so its postinstall resolved the hoisted `0.25.12` binary and
  died. `allowBuilds: {esbuild: true}` plus a direct `esbuild@0.28.2` devDependency make pnpm record the platform
  binaries; the lockfile gained only `@esbuild/*@0.28.2` entries (265 lines, no other version drift) —
  commit `67e4c6f`, released as tag `v0.1.1`
- [x] P0 — repository, tooling, CI, README and tag `v0.0.0` — details in `## Archive`

## Phase 1 summary

| Area | Evidence |
|---|---|
| Contracts | 20 Zod schemas in `packages/schema`; 20 tests, strict typecheck |
| Database | 20 tables, 64 indexes, `pg_trgm` + `vector`; reset on Neon |
| Taxonomy | 249 countries, 11 ISCED-F broad fields, 8 ROR institutions; idempotent loader |
| Seed dataset | 22 scholarships, 22 eligibility rows, 159 evidence rows; 22 of 33 drafts passed the evidence audit |
| Fetcher | robots rules, ≥1 s per host, `If-None-Match`/`If-Modified-Since`, SHA-256; live crawls of 3 approved sources |
| Discovery | JSON-LD and RSS parsers with invalid-block reporting; `parse` CLI |
| Extraction | `MockExtractor` (CR-5) plus `verifyExtraction`, which nulls every unproven claim |
| Normalisation | currency, country, institution, discipline, date and effort normalisers; 38 tests |
| Dedupe | canonical URL, fingerprint and trigram review band; 20 tests |
| Verification | 60/40 confidence score, `verified|extracted|rejected`, schema-valid verification event; `verify` CLI |
| Rollover | status machine, closed and projected cycles, stated deadline never overwritten; 22 tests |
| End to end | offline chain on committed fixtures; 6 tests and two CLI runs |
| Gate | `pnpm typecheck`, `pnpm lint`, `pnpm test` (32 files, 212 tests), `pnpm build`, `pnpm db:ping` |

Commits: `4bbf518` · `4a94196` · `d5d18dc` · `bd96d33` · `3b52758` · `3e43917` · `d73b50d` · `1608580` ·
`df8db55` · `9ebdf6d` · `8e0d0cd` · `72bc534` · `79c322d` · `3888b02` · `a5651f2` plus the phase-end state
commit. Tag: `v0.1.0` on the merge commit.

Risks: the dataset is 22 against a 60 target (CR-10); there is no real extractor yet (CR-5), so real award
discovery still needs the link-following extractor or the DAAD data file; events, review items, cycles and crawl
state are built but not persisted until the Phase 4 cron task. Blocked: nothing.

## Phase 2 summary

| Area | Evidence |
|---|---|
| Tokens | `app/tokens.css` as the only colour source, mapped with `@theme inline`; `pnpm check:contrast` audits 15 pairs in both themes |
| Theme | inline body script reads the cookie before paint, mirrors it on toggle; no FOUC, `data-theme` survives a reload (e2e) |
| Type | Inter and Fraunces self-hosted through `next/font/local` with their OFL licences; paper grain is an inline SVG tile |
| Shell | skip link, sticky header, theme toggle, one palette mounted in the root layout |
| Filter engine | pure `buildPlan` with self-excluded facet counts; the URL is the only filter state; 22/11/8/4/4/0 row readings on Neon |
| Palette | token grammar (`level`, `country`, `amount`, `cur`, `q`, …) with an explanation of every skipped token; `Cmd/Ctrl+K` |
| Cards | award and effort meters, status/verification badges, UTC deadline urgency, count ticker that respects reduced motion |
| Results | header, sort and page size in the URL, canonical pagination links, four distinct empty states and an outage state |
| Detail | intercepted drawer and full page share one loader; tri-state checklist with folded verbatim evidence; source trust |
| Responsive | native `<dialog>` filter sheet below `lg`, drawer as a phone sheet and a `sm` side panel; motion only under `no-preference` |
| Metadata | per-record title/description/canonical, one `MonetaryGrant` JSON-LD record, 1200×630 OG card from the same loader |
| Gate | typecheck, lint, 64 files / 455 tests, contrast, build, 19/19 Playwright, axe on six surfaces, Lighthouse budgets |

Feature commits: `db2c9e2` · `559df9f` · `6b66674` · `6d38115` · `90a3f29` · `66e8de5` · `bcab51e` · `1a8aafa` ·
`35614de` · `0651a0d` · `73511bb` · `94b4363` · `d7bfb53` · `febc805` · `bcab1f3`, one state commit per task.
Tag: `v0.2.0` on the merge commit.

Risks: the catalogue is still 22 rows (CR-10), so the filters, the virtualization and the OG card are proven on a
small set; `NEXT_PUBLIC_SITE_URL` is unset, so canonical and `og:url` fall back to `localhost:3000` until P4-T08;
the `browser` CI job ran green on its first real run (run `49000033384`, 1m46s); Lighthouse scores are one sample
each and performance ranged 0.91–0.98 across runs on the same build (Speed Index is the noisy metric; LCP stayed
0.2 s, CLS 0). Saved filters do not persist yet (P3-T06). Blocked: nothing.

## Verification Log

Phase 2 phase-end gate, merge and release (2026-12-11 gate, 2026-12-12 release):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4 tests).
- `pnpm test` → PASS — 64 files, 455 tests, re-run **four** consecutive times green after the fix below. The
  first gate run failed once: `apps/web/src/search/query.test.ts > stays inside the latency budget` hit
  vitest's 5 s default while performing six round-trips to the hosted database. The assertion (2000 ms
  average) was untouched; the test now declares a 30 s harness timeout so a cold connection cannot look like a
  slow query. Four further full-suite runs and four runs of the two Neon-guarded files alone were green.
- `pnpm build` → PASS — `ƒ /`, `ƒ /(.)s/[slug]`, `ƒ /s/[slug]`, `ƒ /s/[slug]/opengraph-image`, `○ /icon.svg`,
  `○ /_not-found`.
- `pnpm exec playwright test` → PASS — **19/19** in 19.3 s against `next start` on `127.0.0.1:3000`.
- `node scripts/lighthouse.mjs` → PASS (exit 0), `assertion-results.json` empty across two runs. First run: `/`
  performance 0.91 (Speed Index 4.2 s while FCP and LCP were both 0.2 s), accessibility 1, best practices 1,
  SEO 1, TBT 0 ms, CLS 0.0001; the detail page 1/1/1/1, LCP 202 ms, TBT 2 ms. Second run on the same build: `/`
  performance 0.97 (Speed Index 1.9 s), detail 1. Every error-level assertion held in both. The 0.91 is one
  screenshot-timing sample, not a code change — nothing but docs and a test timeout moved between runs — and is
  recorded here rather than hidden.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 258 tracked text files scanned.
- Merge and tag: `phase/2-design-system` into `main` with `--no-ff` on 2026-12-12, annotated tag `v0.2.0` on the
  merge commit `9b7662b`.
- CI run `49000033384` on `main` (2026-12-12) → PASS — `Verify` 1m28s and the first real `Browser` job 1m46s
  (migrate, seed taxonomy and scholarships, install Chromium, Playwright, Lighthouse).

Phase 2 per-task evidence (condensed; the full text of every block survives in
`git log -- docs/project-state/STATUS.md`, and each task commit carries its own numbers):

- P2-T14 browser gate — 64 files/455 tests, build with four dynamic routes, 19/19 Playwright, axe clean on six
  surfaces, Lighthouse exit 0 (`/` 0.95-0.98, detail 1; LCP 0.2 s, CLS 0, TBT 0-10 ms). Four defects fixed: the
  `Intl.DisplayNames` hydration mismatch that wiped `data-theme` (D037), the palette keycap's WCAG 2.5.3
  failure, a `/favicon.ico` 404 (`app/icon.svg`), and `next dev` writing `AGENTS.md` while flipping
  `next-env.d.ts`.
- P2-T13 metadata, JSON-LD and cards — 30 new tests (417 to 447), 33/33 browser checks: canonical/OG/Twitter on
  the configured origin, one `MonetaryGrant` with the exact `1400 EUR` amount and stated study countries, a
  record with no amount claiming none, both cards real 1200x630 PNGs, the drawer emitting no second record, a
  404 for an unknown slug with a branded card. Satori cannot parse a variable font in this build, so the faces
  are flattened (`src/fonts/static.ts`); equal amount bounds now print once.
- P2-T12 sheets and motion — 12 new tests (417 total), 32/32 checks at 390x844 and 1280x900; the sheet is 85% of
  the viewport and stays open on a facet click, the drawer a 92% sheet and a 576 px panel, and with reduced
  motion the dialog computes `animation-name: none`. The UA `max-height` clipped the panel until `max-h-none`.
- P2-T11 drawer and detail — 18 new tests (405 total), 23/23 checks (direct page 200, a refresh stays, one
  dialog, Escape and Close return to `/?level=pg`, an unknown slug 404, an outage never a false 404).
- P2-T10 results — 14 new tests (387 total), 27/27 checks (`?size=12` gives Page 1 of 2, page 2 keeps the size,
  `?q=zzzz` names the query, `?min=1000` is a filter empty state, `?page=99` is past the end).
- P2-T09 cards and meters — 28 tests (373 total), 12/12 checks (22 cards, 8 amounts and 18 deadlines unknown,
  matching 14/22 amounts and 4/22 deadlines).
- P2-T08 palette — 78 tests (22 grammar), 48 files/345 total, 13/13 checks (`Ctrl+K`, the preview, the
  canonical apply, an amount without a currency refused).
- P2-T07 rail and URL — 32 new tests (314 total); live `/` 22, `?level=pg` 11, `?country=DE` 8, both 4,
  `?q=daad` 4, `?min=1000` 0; `/` became dynamic and Turbopack rejected a literal `new URL(import.meta.url)`.
- P2-T06 plan and query — 15 tests (7 on Neon, 184.2 ms average over 5 warm runs), 282 total; a bare `sql`
  array parameter and a tied sort key were the two defects it caught.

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
  record.

## Open Questions

- None blocking. `DATABASE_URL` is present in the user-owned `.env` and `pnpm db:ping` passes.
- Sources: all three approved 2026-12-07 with `approved_by` and `approved_at` in `sources.seed.yaml`.
- Seed dataset: 22 verified records against a plan target of 60. Remaining gaps are sites that block automated
  fetches (Oxford, Melbourne, Monash return HTTP 403), pages that state no `effort`, and pages with no stated
  level; they stay dropped rather than guessed (CR-10 option A).

## Change Requests (pending / approved / rejected)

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
- The discover page is server-rendered per filter change (`ƒ /`). Result cards in P2-T09 and virtualized results in
  P2-T10 may revisit the fetch/route shape; P4-T02 measures the budget once the surface is complete.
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
  drawer adds no second record. Personal matching against a profile stays in P3-T03; the checklist explicitly
  shows what the provider states, not a verdict about the reader.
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
