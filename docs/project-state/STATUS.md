# STATUS (last updated: 2026-12-11T17:05:00Z)

## Active

- Phase: 2 — Design system, filter engine, drawer | **complete, merged to `main` and tagged `v0.2.0`** on
  2026-12-11. Gate state: `CONTINUE: PHASE 2` (2026-12-09) is spent; Phase 3 needs `CONTINUE: PHASE 3`.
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
  `main` (no fast-forward) and tagged `v0.2.0` — commits `febc805`, `417726a`, `bcab1f3` plus this state commit

- [x] P2-T14 Playwright e2e, axe and Lighthouse CI — `e2e/` runs against the production build
  (`playwright.config.ts` starts `next start` on `127.0.0.1:3000`; `pnpm e2e` builds first): the shell and
  catalogue, facet chips, pagination, the palette, the intercepted drawer, the empty states and the theme after
  a reload, plus `metadata.spec.ts` reading the head, the one JSON-LD record, the 1200×630 PNG and the 404 with
  its fallback card. `e2e/a11y.ts` audits WCAG 2.0/2.1/2.2 A and AA plus `best-practice` on the catalogue, a
  filtered page, the detail page, the open drawer, the palette and the phone filter sheet, and
  `accessibility.spec.ts` proves the skip link moves focus to `#main`. `lighthouserc.cjs` makes accessibility,
  best practices, SEO and CLS errors and performance/LCP/TBT warnings; `scripts/lighthouse.mjs` hands
  `@lhci/cli` Playwright's own Chromium through `CHROME_PATH`. A new CI `browser` job migrates and seeds the
  Postgres service, installs Chromium, builds, then runs both. Four real defects fell out of the runtime pass:
  a hydration text mismatch (`Intl.DisplayNames` — D037, fixed with a generated ISO map), a WCAG 2.5.3 failure
  on the palette keycap, a `/favicon.ico` 404 (now `app/icon.svg`), and `next dev` writing an untracked
  `AGENTS.md` and flipping `next-env.d.ts` (`agentRules`/`experimental.agentUpgrade` disabled). 8 new tests
  (2 heading-level, 6 labels); 19/19 browser checks and Lighthouse exit 0 — commit `febc805`

- [x] P2-T13 Per-scholarship metadata, JSON-LD and OG card — `src/site.ts` reads `NEXT_PUBLIC_SITE_URL` (origin
  only, localhost fallback, malformed value ignored) and `app/layout.tsx` adds `metadataBase` plus the
  `%s | Bursary` title template. `src/scholarship/metadata.ts` turns one record into title, description, a
  slug-canonical and matching Open Graph/Twitter tags; `app/s/[slug]/page.tsx` generates them from the same
  rewrapped `cache`d loader the page body uses. `src/scholarship/json-ld.ts` emits schema.org `MonetaryGrant`
  with the funder, the provider source as `sameAs`, `dateModified` from `lastVerifiedAt`, an amount only when
  minimum and maximum are one stated figure, and `eligibleRegion` only from stated study countries;
  `serializeJsonLd` escapes `<`, `>` and `&`. `src/scholarship/og.ts` derives the card copy (unknown values said
  plainly) and `app/s/[slug]/opengraph-image.tsx` renders a 1200×630 PNG with the self-hosted faces, falling back
  to Satori's built-in font if the files cannot be read. `src/fonts/static.ts` flattens a variable font to its
  default instance, because this Satori build never loads the `name` table and crashes on any `fvar`. The runtime
  pass also exposed `formatAmountRange` printing an exact amount as `€1,400–€1,400`; equal bounds now render
  once. 30 new tests across the flattening, JSON-LD, metadata, card copy and site suites, plus 33 real-browser
  checks — commit `d7bfb53`

- [x] P2-T12 Responsive sheets and reduced-motion audit — `src/filter/filter-sheet.tsx` adds a `lg:hidden`
  trigger that opens a native `<dialog>` bottom sheet holding the same `FilterRail`; `idPrefix="sheet-"` keeps
  the duplicated checkbox and save-dialog IDs unique, and choosing a facet navigates the URL without closing the
  sheet so several filters can be set in one visit. The desktop rail now sits in a sticky `hidden lg:block`
  column. `DrawerShell` is a full-width 92dvh bottom sheet on phones and a right-hand `max-w-xl` panel from
  `sm`, with `max-h-none` so the UA default cannot clip it. `dialog[open]` and its backdrop animate only inside
  `@media (prefers-reduced-motion: no-preference)`; the base reset still caps transitions, and a motion audit
  test reads the shipped stylesheet so an animation added outside that query fails CI. 12 new tests (5 sheet
  markup, 1 page wiring, 1 drawer classes, 5 motion audit) and 32 real-browser checks — commit `94b4363`

- [x] P2-T11 Detail drawer, eligibility checklist and source trust — `src/scholarship/detail.ts` defines the
  `ScholarshipDetail` contract and a pure `eligibilityChecklist` with three honest states (`yes`, `no`,
  `unknown`); an empty `citizenship_in` means open to all (D028), an explicit `false` is a `no`, and a never-stated
  field is `unknown`, never `no`. `detail-query.ts` loads the row, its eligibility block and its evidence quotes
  through Drizzle; `ScholarshipDetail` renders the facts, the checklist with folded verbatim evidence, and
  `SourceTrust` (provider page, apply link, last-verified date, quote count, confidence). `app/@drawer/(.)s/[slug]`
  intercepts a client navigation into `DrawerShell`, a native `<dialog>` opened with `showModal`; Close, Escape and
  a backdrop click all go back through history to the filtered page. A direct visit or refresh renders
  `app/s/[slug]/page.tsx`, an unknown slug is a 404, and a database failure stays `DetailUnavailable` rather than
  pretending the record does not exist. 18 new tests (10 checklist/quote pure, 6 markup/route, 2 Neon-guarded
  loader) and 23 real-browser checks — commit `73511bb`

- [x] P2-T10 Results header, pagination, virtualization and empty states — `ResultsHeader` puts the visible
  `CountTicker` beside `ResultControls`, two client selects that write `sort` and `size` through
  `useFilterNavigation`; neither is a filter, so `CLEARED_FILTERS` leaves them alone. `Pagination` renders
  previous/next links built from `serializeFilter`, states "Page n of m", clamps an out-of-range page and
  disappears for a single page. Result `<li>`s carry the `.result-row` class from `globals.css`
  (`content-visibility: auto` plus `contain-intrinsic-size: auto 20rem`), which is browser-native
  virtualization with no dependency. `EmptyResults` separates a failed search (names the query, clear search
  and clear all), a filter that excluded everything, an empty catalogue, and a page past the end;
  `ResultsUnavailable` keeps a database outage distinct from an empty catalogue. 14 new tests and 27
  real-browser checks — commit `0651a0d`

- [x] P2-T09 Scholarship card and meters — `src/scholarship/` adds `ScholarshipCard` (title landmark, provider
  and levels, summary, status and verification badges, award and effort meters, award type, deadline urgency,
  source-check date) rendered for every row on the Discover page. `meters.ts` maps an amount to a logarithmic
  track (`awardSpan`: interval for a range, marker for a one-sided value) and an effort level to five pips;
  `deadline.ts` counts UTC days (passed/today danger, ≤7 warn, ≤30 neutral, beyond that the named date);
  `badges.tsx` maps each stored status to a tone. `CountTicker` eases the total when a filter changes, hides the
  animated number from assistive technology and announces the final count once; reduced motion skips the easing.
  28 new tests (meters, deadline, ticker arithmetic, card/badge/ticker markup) and 12 real-browser checks —
  commit `35614de`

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

Phase 2 phase-end gate, merge and release (2026-12-11):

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
- Merge and tag: `phase/2-design-system` into `main` with `--no-ff`, annotated tag `v0.2.0` on the merge commit.
- CI run `49000033384` on `main` → PASS — `Verify` 1m28s and the first real `Browser` job 1m46s (migrate, seed
  taxonomy and scholarships, install Chromium, Playwright, Lighthouse).

Phase 2 Playwright e2e, axe and Lighthouse CI (2026-12-11):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm test` → PASS — 64 files, 455 tests (8 new: the
  two heading-level cases and six label cases); `pnpm check:contrast` → PASS (4 tests).
- `pnpm build` → PASS — `/`, `/(.)s/[slug]`, `/s/[slug]` and `/s/[slug]/opengraph-image` dynamic, `/icon.svg`
  static.
- `pnpm exec playwright test` → PASS — **19/19** against `next start`: the skip link is the first focusable
  element and moves focus to `#main`; the catalogue renders 22 rows; `#level-pg` writes `?level=pg` and the chip
  clears it; `?size=12` pages to "Page 2 of 2" with the page size kept; `Ctrl+K` applies `level:pg country:DE`
  and closes; a card title opens `dialog[aria-label="Scholarship details"]` and Escape returns to the filtered
  URL; `?q=zzzz` keeps the failed-search copy distinct from an empty catalogue; the theme survives a reload;
  metadata carries description, canonical, OG/Twitter tags matched to the image, exactly one `MonetaryGrant` and
  the `1400 EUR` amount; the card endpoint is a real 1200×630 PNG; an unknown slug is 404 with a fallback card.
  Axe reports no violations on the catalogue, a filtered page, a detail page, the open drawer, the palette or
  the phone sheet.
- `node scripts/lighthouse.mjs` → PASS (exit 0), `assertion-results.json` empty — `/` performance 0.95–0.98,
  accessibility 1, best practices 1, SEO 1; `/s/intermaths…` performance 1, accessibility 1, best practices 1,
  SEO 1. LCP 0.2 s, CLS 0, TBT 0–10 ms on both.
- The defects the runtime pass exposed and their fixes: **hydration (React #418)** — Node rendered "Hong Kong
  SAR China" where Chromium rendered "Hong Kong", the mismatch regenerated the tree and wiped `data-theme`, so
  the theme was lost on reload; labels now come from the generated ISO map (D037) and a probe shows a clean
  console and `dark` surviving a reload. **axe `label-content-name-mismatch`** — the header button's visible
  "Ctrl K" keycap was not in its accessible name; it is now generated content beside `aria-keyshortcuts`.
  **`errors-in-console`** — `/favicon.ico` 404; `app/icon.svg` uses the accent/paper tokens and best practices
  rose from 0.96 to 1.0. **`next dev` pollution** — an untracked `apps/web/AGENTS.md` and a rewritten
  `next-env.d.ts`; both generators are off in `next.config.ts`.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, tracked text scanned.

Phase 2 per-scholarship metadata, JSON-LD and OG card (2026-12-11):

- `pnpm exec vitest run apps/web/src/fonts apps/web/src/scholarship/og.test.ts
  apps/web/src/scholarship/json-ld.test.ts apps/web/src/scholarship/metadata.test.ts apps/web/src/site.test.ts`
  → PASS — 6 files, 36 tests; the whole suite grew from 417 to 447, so 30 tests are new in this task: the JSON-LD record names a `MonetaryGrant` with its funder and
  `sameAs`, states `amount` only for one exact figure with a currency (never a range, never without a unit), lists
  `eligibleRegion` only from stated countries, omits the provider URL when absent, and escapes `<`, `>` and `&`
  while remaining parseable JSON; metadata titles/describes the page from the record, makes the slug the canonical,
  and mirrors title/summary into Open Graph and Twitter; the card copy states provider, amount and deadline, says
  "Amount not stated"/"Deadline not stated" instead of guessing, truncates on a word boundary and renders at
  1200×630; the route uses the shared loader, `flattenVariableFont`, a process-level cache and the no-font
  fallback; the site origin keeps only a configured origin, ignores a malformed value and falls back to
  localhost.
- `pnpm test` → PASS — 63 files, 447 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm build` (with `NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3100`) → PASS — adds `ƒ /s/[slug]/opengraph-image`
  beside the existing dynamic routes; `pnpm build` again with the unset variable → PASS.
- Runtime in Chromium (Playwright 1.65.2 against the cached 1254 headless shell, `next start` on port 3100) →
  PASS — 33/33 checks: the detail page returns 200 with the title `InterMaths … | Bursary`, a description from the
  summary, an absolute canonical and `og:url` on the configured origin, `og:type=article`, `og:site_name=Bursary`,
  an `og:image` under `/s/<slug>/opengraph-image`, a `summary_large_image` Twitter card whose image matches; one
  JSON-LD script carries `MonetaryGrant`, the page URL, the provider source as `sameAs`, the provider funder, the
  exact `1400 EUR` amount, Italy/Germany/Austria as stated study countries and a `dateModified`; the page states
  `€1,400` once; the Nsouli record (no amount, no study countries) has neither `amount` nor `eligibleRegion` and
  still gets its own metadata; both cards are real 1200×630 PNGs (78,085 and ~56k bytes) and the Nsouli card says
  "Amount not stated"/"Deadline not stated"; the intercepted drawer adds no second JSON-LD; an unknown slug is a
  404 for the page while its card endpoint still returns a branded 1200×630 PNG; no unexpected console errors.
- Two real defects the runtime pass caught: this `@vercel/og` build throws `Cannot read properties of undefined
  (reading '256')` for **any** variable font because its fontkit never loads the `name` table (reproduced for both
  committed faces, and rendering succeeds without fonts), fixed by flattening each face to its default instance;
  and `formatAmountRange` printed an exact award as `€1,400–€1,400`, now collapsed to one value with unit tests
  for the exact, open-minimum and open-maximum shapes.
- Visual check of both generated PNGs → PASS — the brand faces, title, provider line and both fact cards render
  without clipping or overflow.

Phase 2 earlier tasks (condensed; the full text of each block survives in
`git log -- docs/project-state/STATUS.md`):

- P2-T12 sheets and reduced motion — vitest 6 files/41 tests (12 new), 58 files/417 tests overall; the three
  dynamic routes stay dynamic; 32/32 browser checks at 390×844 and 1280×900 (the phone sheet is 85% tall and
  stays open when a facet is ticked; the drawer is a 92% bottom sheet and a 576 px right panel; with
  `reducedMotion: "reduce"` the dialog computes `animation-name: none`). The desktop check caught the UA
  `max-height` clipping the panel to 862 px, fixed with `max-h-none` — commit `94b4363`
- P2-T11 detail drawer — vitest 8 files/60 tests (18 new), 56 files/405 tests overall; the Neon loader returns
  1400 EUR, `pg`, IT/DE and the level and study-country evidence; 23/23 browser checks (direct page 200, a
  refresh keeps the page, a card title opens one dialog, Escape and Close return to `/?level=pg`, an unknown
  slug is 404) — commit `73511bb`
- P2-T10 results header, pagination and empty states — vitest 5 files/42 tests (14 new), 53 files/387 tests;
  27/27 browser checks (`?size=12` gives "Page 1 of 2", page 2 keeps the size, `?q=zzzz` names the query,
  `?min=1000` is a filter empty state, `?page=99` is past the end) — commit `0651a0d`
- P2-T09 card and meters — vitest 4 files/28 tests, 52 files/373 tests; 12/12 browser checks (22 cards, 8 "Amount
  unknown" and 18 "Deadline unknown", matching 14/22 amounts and 4/22 deadlines) — commit `35614de`
- P2-T08 palette and token grammar — 8 files/78 tests (22 grammar, 2 store, 7 markup), 48 files/345 tests; 13/13
  browser checks (`Ctrl+K`, the preview, the canonical apply, `amount:>5000` skipped for want of a currency) —
  commit `1a8aafa`
- P2-T07 filter rail and URL state — 3 files/32 tests, 45 files/314 tests; live `/` 22, `?level=pg` 11,
  `?country=DE` 8, `?level=pg&country=DE` 4, `?q=daad` 4, `?min=1000` 0; the build made `/` dynamic and
  Turbopack rejected a literal `new URL(..., import.meta.url)` — commit `bcab51e`
- P2-T06 search plan and query builder — 2 files/15 tests (8 pure, 7 Neon integration, 184.2 ms average over 5
  warm runs), 42 files/282 tests; two defects caught: a bare `sql` array parameter emitted a malformed literal,
  and a tied sort key repeated a row across pages — commit `66e8de5`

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
