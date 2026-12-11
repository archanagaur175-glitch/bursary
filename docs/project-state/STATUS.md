# STATUS (last updated: 2026-12-11T15:27:01Z)

## Active

- Phase: 2 — Design system, filter engine, drawer | Gate state: **`CONTINUE: PHASE 2` granted 2026-12-09**;
  work is on `phase/2-design-system` from `v0.1.1`
- Current task: P2-T13 is done (per-scholarship metadata, `MonetaryGrant` JSON-LD and the 1200×630 OG card).
- Next Action (single concrete step): implement P2-T14 — Playwright e2e, axe and Lighthouse CI.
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
  `v0.1.1` on `main`.

## Completed (newest first)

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

- [x] P2-T08 Command palette and token grammar — `src/search/tokens.ts` parses one line into
  `{ filter, recognised, problems }`: tokens for level, country, citizenship, field, award, effort, status,
  recurrence, currency, amount, deadline, unknown and sort; quoted spans, comma lists, enum labels and aliases.
  A bad token is reported and skipped, never half-applied, and a currency pass runs first so `amount` can follow
  or precede `cur`. `src/filter/palette-store.ts` shares the open flag between the header trigger and the dialog;
  `CommandPalette` is mounted once in the root layout, opens on `Cmd/Ctrl+K` or the header button, reads the
  current filter from the URL, previews resolved labels and skipped tokens, applies through `useFilterNavigation`
  to `/`, and closes on Enter, Cancel, Escape or a backdrop click. 31 new tests (22 grammar, 2 store, 7 markup)
  and 13 real-browser checks — commit `1a8aafa`

- [x] P2-T07 Filter rail and URL state — `src/search/url.ts` is the canonical filter ↔ query-string grammar
  (schema-checked, bad values dropped, wrong-way range dropped as a pair, defaults omitted, lists sorted);
  `src/filter/` adds `FilterRail` (self-excluded counts, zero-count options disabled, long lists in `<details>`,
  "Updating results…" via `useTransition`), `ActiveFilterBar` (one removable chip per value, clear-all that keeps
  sort) and an honest `SaveFilterDialog` that copies the link instead of pretending to save. `app/page.tsx`
  renders the Discover surface from the URL and a lazily created pool; `/` is now dynamic. 32 new tests
  (URL/active pure + rail markup) — commit `bcab51e`

- [x] P2-T06 Search plan and query builder — `src/search/plan.ts` is a pure filter → clause translator with facet
  self-exclusion and an `impossible` clause for an amount range without a currency; `src/search/query.ts` runs the
  total, six self-excluded facet counts and the ordered page through Drizzle (`arrayOverlaps`/`arrayContains`/
  `inArray`, `scholarships.id` tiebreak). 15 tests (8 pure, 7 Neon integration with a 184.2 ms average over 5 warm
  runs) — commit `66e8de5`

- [x] P2-T05 Shell and theme toggle — `<SkipLink />`, `<TopBar />` (sticky, `z-(--layer-header)`, blurred
  `bg-paper/95`) and the inline icon set live in `src/ui`; the root layout renders skip link, header and theme
  script in order, and the home page supplies `<main id="main">` with the new type scale. `ThemeToggle` adopts the
  bootstrap's `data-theme` in an effect (no hydration mismatch), flips it through `applyTheme` and rewrites the
  cookie. 6 new tests — commit `90a3f29`

- [x] P2-T04 UI primitives — `src/ui/` adds `Button` (primary/secondary/ghost, two sizes, `type="button"` default),
  `Input`, `Select`, `Checkbox` with a wrapping label, `Badge` (five tones), `Card`, the `cx` joiner and
  `useReducedMotion` (one module store, server snapshot `false`). Every variant uses an audited colour pair and the
  global focus ring is preserved. 13 unit tests render static markup; `vitest.config.ts` compiles test JSX with
  `oxc.jsx.runtime = "automatic"` — commit `6d38115`

- [x] P2-T03 Self-hosted fonts and paper grain — `src/fonts/` commits Inter (857 kB) and Fraunces (352 kB) as
  variable faces with their OFL licences and a README recording upstream and licence; `fonts.ts` wires them
  through `next/font/local` and the layout applies both classes to `<html>`. The base layer applies the type scale
  to h1–h4, code and small text, and `--texture-grain` carries an inline SVG noise tile (5.5% light, 9% dark) on
  the body. Build fingerprints both faces and emits the tile; 7 unit tests — commit `6b66674`

- [x] P2-T02 Theme bootstrap and cookie mirror — `src/theme/script.ts` exports `THEME_SCRIPT`, `THEME_COOKIE`,
  `applyTheme` and `isTheme`; the root layout inlines the script first in `<body>` so `<html>` carries
  `data-theme` and `color-scheme` before paint, with `suppressHydrationWarning` for the attributes React did not
  render. 10 unit tests execute the shipped script string against stubs (stored choice, OS fallback, junk value,
  missing `matchMedia`, cookie among others, write-then-read round trip); build HTML carries the script before
  `<main>` — commit `559df9f`

- [x] P2-T01 Design tokens, Tailwind mapping and contrast audit — `apps/web/app/tokens.css` defines light and dark
  values for colour, type, corners, elevation, motion, layers and font families; `globals.css` maps them into
  Tailwind v4 with `@theme inline` and adds the base layer (body colours, link colour, focus ring, reduced-motion
  reset). `src/theme/color.ts` implements WCAG 2.2 luminance and ratio, `css-tokens.ts` parses the shipped
  stylesheet and `contrast.ts` audits 15 pairs in both themes; `pnpm check:contrast` is a named CI step. 19 unit
  tests; typecheck, lint, 231 tests and build pass — commit `db2c9e2`

- [x] CI fix (CR-11) — `pnpm install --frozen-lockfile` failed on a fresh checkout: pnpm 11.9.0 no longer reads
  `onlyBuiltDependencies` (build approvals moved to `allowBuilds`), and it recorded vite's optional peer
  `esbuild@0.28.2` as an empty lockfile snapshot, so its postinstall resolved the hoisted `0.25.12` binary and
  died. `allowBuilds: {esbuild: true}` plus a direct `esbuild@0.28.2` devDependency make pnpm record the platform
  binaries; the lockfile gained only `@esbuild/*@0.28.2` entries (265 lines, no other version drift) —
  commit `67e4c6f`, released as tag `v0.1.1`
- [x] P1-T16 Phase-end gate and release — `pnpm typecheck`, `pnpm lint`, `pnpm test` (32 files, 212 tests),
  `pnpm build`, `pnpm db:ping` and `pnpm prepush:check` all passed; `phase/1-schema-pipeline` merged to `main`
  and tagged `v0.1.0` — see the phase summary below
- [x] P1-T15 Offline end-to-end — `e2e/run.ts` (`runEndToEnd` runs extractor → `verifyAndScore` → `dedupeCandidate`
  → `rolloverRecord`, accepting only new verified records and queueing near-duplicates) plus an `extract` CLI
  command and committed fixtures under `packages/pipeline/fixtures/e2e/`; 6 unit tests and two CLI runs —
  commit `a5651f2`
- [x] P1-T14 Rollover — `rollover/status.ts` (unverified untouched, a passed deadline closes and projects the
  next `annual`/`biannual` cycle with `projected = true`, stale witnesses advance to the first future date,
  month-end clamping, no projection for `one_time`/`rolling`/`unknown`) and `rollover/job.ts`; a `rollover` CLI
  command with `--today`, `--out` and `--cycles`; 22 unit tests — commit `3888b02`
- [x] P1-T13 Verification and confidence — `verify/scoring.ts` (`verifyAndScore` combines 60% proven-claim
  coverage with 40% extractor confidence, maps the result to `verified|extracted|rejected` and emits a
  `verificationEventSchema` record) plus a `verify` CLI command; command implementations moved to `commands/`;
  8 unit tests and three CLI runs — commit `79c322d`
- [x] P1-T12 Dedupe — `dedupe/canonical.ts` (https URL, tracking-free query, fingerprint), `dedupe/trigram.ts`
  (Jaccard over padded trigrams), `dedupe/dedupe.ts` (`dedupeCandidate`: URL and fingerprint duplicates, a trigram
  review band that emits a schema-valid `duplicate` review item, ties to the first match); 20 unit tests —
  commit `72bc534`
- [x] P1-T11 Normalizers — `normalize/key.ts`, `currency.ts`, `country.ts`, `institution.ts`, `discipline.ts`,
  `dates.ts` and `effort.ts` (D013 keyword classification); 38 unit tests including the committed reference
  seeds — commit `8e0d0cd`
- [x] P1-T10 Extractor and verifier — `extract/types.ts`, `extract/mock.ts` (`MockExtractor`, CR-5),
  `verify/page-text.ts`, `verify/claims.ts` and `verify/evidence.ts` (nulls unproven claims, rejects a candidate
  without a level proof); 18 unit tests — commit `9ebdf6d`
- [x] P1-T09 Parsers — `parse/jsonld.ts`, `parse/rss.ts`, `parse/inspect.ts` and a `parse` CLI command; fixtures
  and 21 unit tests — commit `df8db55`
- [x] P1-T08 Fetcher — `fetch/robots.ts`, `fetch/document.ts`, `fetch/state.ts` and a `crawl` CLI command; tests
  cover wildcard robots rules, crawl delay, 304 revalidation, binary bodies and a blocked path — commit `1608580`
- [x] P1-T07 Source registry — `sources.seed.yaml` (Erasmus Mundus, DAAD, Edinburgh), YAML loader and a `sources`
  CLI command — commit `d73b50d`; **human sign-off recorded 2026-12-07** and all three sources enabled
- [x] P1-T06 Pipeline CLI skeleton and `report` — `report` validates a seed dataset and prints facet counts and
  completeness — commit `3e43917`
- [x] P1-T05b Dataset growth (CR-10 "do it now") — recovered four drafts, added five records from pages fetched
  in-session; 22 of 33 drafts promoted and loaded — commit `3b52758` *(below the 60 target; CR-10 stands)*
- [x] P1-T05a Seed validation pipeline — robots-aware fetch, HTML text, evidence audit with numeric check,
  unproven fields nulled, 13 of 28 drafts promoted and loaded — commit `bd96d33`
- [x] P1-T04 Taxonomy seeds — ISO 3166 (249), ISCED-F broad fields (11), ROR subset (8), idempotent loader —
  commit `d5d18dc`
- [x] P1-T02/T03 Drizzle schema and migrations — 20 tables, 64 indexes, reset verified on Neon — commit `4a94196`
- [x] P1-T01 Zod contracts in `packages/schema` — 20 tests pass, build + typecheck clean — commit `4bbf518`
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

## Verification Log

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

Phase 2 responsive sheets and reduced motion (2026-12-10):

- `pnpm exec vitest run apps/web/src/filter apps/web/src/ui/motion-audit.test.ts
  apps/web/src/scholarship/detail.test.tsx` → PASS — 6 files, 41 tests (12 new): the sheet trigger is
  `lg:hidden`, starts `aria-expanded="false"`, points at `#filter-sheet`; the dialog is a bottom sheet
  (`mt-auto`, `85dvh`, rounded top) named by its own heading and close button; its rail uses `sheet-` prefixed
  IDs (including the save dialog) while the desktop `level-pg` stays unique; the trigger counts active filters
  and the footer names the real total, singular included; the page keeps a sticky `hidden lg:block` rail and
  passes the total to the sheet; the drawer carries the bottom-sheet and `sm` side-sheet classes. The motion
  audit proves the reduce reset caps animation, transition and smooth scrolling; every `animation:` in the
  shipped `globals.css` sits inside `@media (prefers-reduced-motion: no-preference)`; both keyframes are named;
  the count ticker still consults `useReducedMotion`; and no component uses an unguarded `animate-*` utility.
- `pnpm test` → PASS — 58 files, 417 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm build`
  → PASS — `/`, `/(.)s/[slug]` and `/s/[slug]` remain dynamic.
- Runtime in Chromium at 390×844 (Playwright 1.65.2 against the cached 1254 headless shell, `next start` on
  port 3100) → PASS — the trigger is visible while the desktop rail is not; opening gives a 390-wide sheet at
  the exact bottom, 717 px (85%) tall, animating as `dialog-in`; ticking `#sheet-level-pg` writes `?level=pg`,
  keeps the sheet open, updates the trigger to "Filters, 1 active" and the footer to "Show 11 scholarships";
  Close and Escape both dismiss it and 11 rows remain; the drawer is a 390-wide bottom sheet 92% tall. With
  `reducedMotion: "reduce"` the dialog computes `animation-name: none` and the button transition duration is
  `1e-05s`.
- Desktop 1280×900 → PASS — the trigger is hidden and the rail visible; the drawer is a 576-wide right panel
  flush to the edge and exactly 900 tall. This check caught a real defect: without `max-h-none` the UA dialog
  `max-height` clipped the panel to 862 px, so the class was added and the build re-verified.
- Compiled stylesheet → PASS — carries `@keyframes dialog-in`, `@keyframes backdrop-in`, `dialog[open]`,
  `lg\:hidden`, `85dvh` and `92dvh`.
- 32/32 browser checks passed.

Phase 2 detail drawer, eligibility and source trust (2026-12-10):

- `pnpm exec vitest run apps/web/src/scholarship` → PASS — 8 files, 60 tests (18 new): every absent checklist
  field is `unknown` while an empty citizenship list is "Open to all citizens"; stated levels, countries,
  disciplines, institution, GPA, age, need and language are named in words; an explicit exclusion gets its own
  `no` row; `false` stays a `no` and `null` stays `unknown`; open age bounds read "18+" / "Up to 29"; `quoteFor`
  returns the first matching stored quote and null when none exists; the detail markup carries its title
  landmark, provider and country, amount range, effort with hours, deadline urgency, award count, the checklist
  and its folded quotes, the provider/apply links, the quote count, the 80% score and the provider notes; the
  outage panel never claims "Not found"; the drawer is a named `<dialog>` with a labelled Close; the layout
  mounts the drawer slot after `children`; both routes load the record and call `notFound()`; and a card title
  links to `/s/[slug]`.
- Neon-guarded loader → PASS — `intermaths-erasmus-mundus-joint-master` returns 1400 EUR min/max, `pg`, study
  countries including IT and DE, and evidence for `eligibility.levels` and `eligibility.study_countries`; an
  unknown slug returns null.
- `pnpm test` → PASS — 56 files, 405 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm build`
  → PASS — `/`, `/(.)s/[slug]` and `/s/[slug]` are all dynamic (`ƒ`).
- Runtime in Chromium (Playwright 1.65.2 API against the cached 1254 headless shell, `next start` on port 3100)
  → PASS — 23/23 checks: a direct `/s/intermaths-erasmus-mundus-joint-master` returns 200 with the full page
  (title, back link, Eligibility, Source and trust, two folded quote disclosures, the provider link and the
  verification score) and no open dialog; a refresh keeps the full page; the filtered `/?level=pg` page links
  its card title, and clicking it opens one `dialog[open]` carrying the record while the result rows stay behind
  it and the URL becomes `/s/…`; Escape returns to `/?level=pg` with the drawer gone; reopening and pressing
  Close does the same; an unknown slug is HTTP 404 and never shows "Details are unavailable".
- Compiled stylesheet → PASS — carries `backdrop\:bg-black`, `h-dvh`, `divide-line`, `border-line-strong` and
  `overflow-y-auto` used by the drawer and checklist.

Phase 2 results header, pagination and empty states (2026-12-10):

- `pnpm exec vitest run apps/web/src/scholarship` → PASS — 5 files, 42 tests (14 new): the header states the
  count, offers all five sorts and 12/24/48 page sizes, marks the current values selected and keeps a
  hand-edited size such as 30 in the list; pagination links to both neighbours while keeping the filter,
  disables the unavailable direction, renders nothing for one page and clamps page 99 of 2 to "Page 2 of 2";
  the search state names the query and links to clear-search and clear-all with the sort preserved; the
  filter state, empty catalogue and past-the-end page have their own copy and targets; the outage state never
  claims an empty catalogue; and the page wires the header, empty states, pagination and `.result-row`.
- `pnpm test` → PASS — 53 files, 387 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS; `pnpm build` → PASS.
- Runtime in Chromium (Playwright 1.65.2 API against the cached 1254 headless shell, `next start` on port 3100)
  → PASS — 27/27 checks: `/` renders 22 cards with the count, sort `deadline` and size 24; choosing 12 writes
  `/?size=12`, renders 12 cards and "Page 1 of 2" with next `/?page=2&size=12`; page 2 renders the remaining 10
  and previous `/?size=12`; choosing `amount` returns to page 1; the shipped stylesheet carries
  `content-visibility` and `contain-intrinsic-size`, and a result row computes `content-visibility: auto`;
  `/?q=zzzz` names the query and offers Clear search; `/?min=1000` is a filter empty state with Clear all
  filters; `/?page=99` says the page is past the end and keeps the 22-award total; `/?level=pg` shows 11.
- `pnpm build` → PASS — `/` remains dynamic (`ƒ`); the compiled stylesheet contains the `.result-row` rule.

Phase 2 scholarship card and meters (2026-12-10):

- `pnpm exec vitest run apps/web/src/scholarship` → PASS — 4 files, 28 tests: the award fraction is monotonic,
  clamped and logarithmic; a two-sided range fills its interval, an open maximum fills from zero and an open
  minimum is a marker; an unknown amount has no bar; effort fills 1–5 pips and none for an unknown level; UTC
  day counting covers passed, today, 1 day, 7 days, 8 days, a distant named date, leap day and invalid input;
  ticker easing starts at the old value, ends exactly at the new one, is partway mid-flight, clamps negatives
  and finishes at zero duration; the card markup carries its title landmark, provider/levels, summary, badges,
  both meter labels, five pips, source-check date, passed/unknown deadline states; the ticker announces the
  final count once and uses the singular for one; and the page renders rows through the card and ticker.
- `pnpm test` → PASS — 52 files, 373 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS; `pnpm build` → PASS.
- Runtime in Chromium (Playwright 1.65.2 API against the cached 1254 headless shell, `next start` on port 3100)
  → PASS — 12/12 checks: `/` renders 22 cards; the first card carries the provider and level line, status and
  verification badges, AWARD and EFFORT meters, five pips and a source-check date; 8 cards say "Amount unknown"
  and 18 say "Deadline unknown", matching the Phase 1 completeness counts (14 of 22 amounts, 4 of 22 deadlines);
  a known award draws a bar; applying `level:pg` through the palette settles the ticker on 11, with the sr-only
  live region reading "11 scholarships"; the filtered page renders 11 cards; `/?level=pg&country=DE` renders 4
  cards, including InterMaths.
- `pnpm build` → PASS — `/` remains dynamic (`ƒ`); the compiled stylesheet carries `bg-surface-sunken`,
  `bg-accent`, `tabular-nums` and `sr-only` used by the new components.

Phase 2 command palette and token grammar (2026-12-10):

- `pnpm exec vitest run apps/web/src/search apps/web/src/filter` → PASS — 8 files, 78 tests (22 grammar, 2 store,
  7 palette/preview markup, plus the earlier URL/active/rail/plan suites). Grammar cases: free text and quoted
  free text, enum codes/labels/aliases, comma lists, a list with one bad value rejected whole, quoted field
  names, currency before or after an amount, commas and operators, amount without a currency refused, reversed
  or oversized amounts, impossible dates, `unknown`, sorts, unknown keys, empty values, one problem for an
  unclosed quote, duplicate-free merges, page reset, and base preservation.
- `pnpm test` → PASS — 48 files, 345 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS; `pnpm build` → PASS.
- Runtime in Chromium (Playwright 1.65.2 API driving the cached 1254 headless shell against `next start` on port
  3100) → PASS — 13/13 checks: the dialog starts closed; `Ctrl+K` opens it and focuses `#palette-input`; the
  preview resolves `level:pg country:DE` to `Level Postgraduate` and `Country Germany`; Enter applies and
  navigates to the canonical `/?level=pg&country=DE` (4 results); the dialog closes on apply; the shortcut
  reopens on the filtered page; `amount:>5000` is shown under "Skipped" with the `cur:EUR` reason and is not
  applied; Escape, Cancel and the header trigger all open/close it correctly; a quoted `field:"computer science"`
  survives as one value.
- `pnpm build` HTML → PASS — the served `/` carries the header trigger (`aria-label="Search filters"`,
  `aria-keyshortcuts="Control+K Meta+K"`, the `Ctrl K` keycap) and the palette dialog with its help text.

Phase 2 filter rail and URL state (2026-12-10):

- `pnpm exec vitest run apps/web/src/search/url.test.ts apps/web/src/search/active.test.ts
  apps/web/src/filter` → PASS — 3 files, 32 new tests (13 URL grammar + 8 active bar + 11 rail markup and page
  wiring). Cases include a full round trip, sorted list values, unknown/uppercase codes, `page=0&size=5000`
  clamped, `before=2027-02-30` rejected, `min>max` dropped as a pair, and "removes every chip by following its
  own clear patch".
- Runtime against Neon (`next start` on port 3100, real HTTP) → PASS — `/` returns 200 with 22 results;
  `/?level=pg` returns 11 with one checked box; `/?country=DE` returns 8; `/?level=pg&country=DE` returns 4 with
  two checked (this corrects the 2 recorded after P2-T07; the four rows — InterMaths and three DAAD awards —
  were listed in P2-T08); a hand-edited
  `/?level=bogus&country=de` still applies the valid country filter; `/?min=1000` (range without a currency)
  returns 0 and the empty state; `/?q=daad` returns 4. The level facet shows 11 for `pg`, matching the filter.
- `pnpm build` → PASS — `/` is `ƒ (Dynamic)`, which is the intended cost of server-rendered results. Turbopack
  rejected the literal `new URL("../../../", import.meta.url)` in `packages/db/src/client.js` as a module
  reference; the root is now assembled from parts with identical runtime resolution, and the build passes.
- `pnpm test` → PASS — 45 files, 314 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS.

Phase 2 search plan and query builder (2026-12-09):

- `pnpm exec vitest run apps/web/src/search` → PASS — 2 files, 15 tests (8 pure plan, 7 integration). Plan cases:
  empty filter yields no clauses, each facet owns one clause, `exclude` drops only that facet, `includeUnknown`
  travels with the array and range clauses, `amountMin` without a currency is `impossible`, bounds pass through with
  a currency, citizenship is its own clause, search text is trimmed.
- Integration cases (against Neon, guarded by `DATABASE_URL` plus `to_regclass('public.scholarships')`): facet total
  equals the row total; the level facet counts itself out (`facets.levels["pg"] === total` and every row has `pg`);
  an active filter leaves the other facet sums equal to the total; an amount range without a currency matches
  nothing; `includeUnknown = false` drops null deadlines; page 2 repeats no slug from page 1; and the average
  over 5 warm runs is **184.2 ms** for the seven queries of one search (total + six facets), asserted under 2000 ms.
- Two real defects the tests caught: a plain `sql` array parameter rendered as a malformed literal (now
  `arrayOverlaps`/`arrayContains`/`inArray`), and pagination repeated a row when the sort key tied (now ordered by
  `scholarships.id` after the sort key).
- `pnpm test` → PASS — 42 files, 282 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS; `pnpm build` → PASS.

Phase 2 shell and theme toggle (2026-12-09):

- `pnpm build` → PASS — the prerendered `index.html` contains the skip link, `<main id="main">`, the labelled
  `nav` and the toggle; the compiled stylesheet contains `.font-display`, `.bg-paper\/95`, `.backdrop-blur-sm`,
  `.sr-only`, `.focus\:not-sr-only` and `z-index:var(--layer-header)`.
- `pnpm exec vitest run apps/web/src/ui apps/web/src/theme` → PASS — 7 files, 48 tests; the shell tests assert the
  skip link, header markup, the honest initial toggle label (`Switch to dark theme`), the mount order in the
  layout and the `main` target, and `nextTheme` flips both ways.
- `pnpm test` → PASS — 40 files, 267 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS.
- Note — the toggle adopts the attribute the inline bootstrap wrote in an effect, so the server markup and the
  first client render match; its rendered state change and focus behaviour are checked with Playwright in P2-T14.

Phase 2 UI primitives (2026-12-09):

- `pnpm exec vitest run apps/web/src/ui` → PASS — 2 files, 13 tests: `cx` joins truthy parts; `Button` defaults to
  `type="button"`, keeps an explicit `type` and `aria-busy`, uses an audited variant class and accepts a caller
  class; `Input` keeps its type and exposes `aria-invalid`; `Select` renders its options; `Checkbox` links its
  label with `for`/`id`; `Card` and `Badge` use `bg-surface`/`text-warn`/`text-on-accent`; the motion store reports
  the live preference, returns `false` on the server, forwards the change event and unsubscribes.
- `pnpm build` → PASS — the compiled stylesheet contains `.bg-accent`, `.text-on-accent`, `.border-line-strong`,
  `.bg-surface-sunken`, `.text-warn`, `.shadow-card` and `.size-4`, so Tailwind resolves the primitive classes
  from `src/ui` and every colour pair in them is one the audit measures.
- `pnpm test` → PASS — 39 files, 261 tests; `pnpm typecheck` → PASS; `pnpm lint` → PASS.
- `apps/web/.next` build HTML was not changed by this task (the page still renders the scaffold copy); the primitives
  first reach the screen in P2-T05, and the rendered focus/motion behaviour is checked in P2-T14.

Phase 2 self-hosted fonts and paper grain (2026-12-09):

- Sources → NOTE — `Inter[opsz,wght].ttf` (857 kB) and `Fraunces[SOFT,WONK,opsz,wght].ttf` (352 kB) plus their
  `OFL.txt` files were fetched from the `google/fonts` OFL directory on 2026-12-09; the sfnt magic bytes and the
  licence headers were checked after download, and `src/fonts/README.md` records family, upstream URL and licence.
- `pnpm build` → PASS — Next.js 16.5.0 emits `Inter_var-s.p.*.ttf` and `Fraunces_var-s.p.*.ttf` under
  `.next/static/media` and defines `--font-body-face` / `--font-heading-face` on the two `<html>` classes; the
  compiled stylesheet contains both variable names, the heading stack and the SVG grain tile.
- `pnpm exec vitest run apps/web/src` → PASS — 5 files, 36 tests (7 new): both faces and licences are committed,
  the config uses `next/font/local`, the layout binds the two classes, the stacks start with the self-hosted
  families with no remote URL, and the grain is an inline SVG tile that differs by theme.
- `pnpm test` → PASS — 37 files, 248 tests; `pnpm typecheck` and `pnpm lint` → PASS.
- `pnpm prepush:check` → PASS — 164 tracked text files scanned.

Phase 2 theme bootstrap (2026-12-09):

- `pnpm exec vitest run apps/web/src/theme` → PASS — 4 files, 29 tests (10 new). The suite executes the shipped
  `THEME_SCRIPT` string with stubbed `window`/`document`: a stored `dark` applies dark, a stored `light` beats a
  dark OS, no cookie follows the OS, a junk value falls back to the OS, a missing `matchMedia` degrades to light
  rather than throwing, and the cookie is found among other cookies.
- `pnpm test` → PASS — 36 files, 241 tests.
- `pnpm build` → PASS — the prerendered `apps/web/.next/server/app/index.html` carries
  `<script>(function(){try{var m=document.cookie…` before `<main>`, so the bootstrap ships inline on a static route.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (zero findings); `pnpm prepush:check` → PASS (162 tracked text files).
- Note — the flash test is a boot-order test, not a screenshot: the script string is proven to apply a theme
  before any body content exists, but the pixel-level check in a real browser lands with Playwright in P2-T14.

Phase 2 design tokens (2026-12-09):

- `pnpm check:contrast` → PASS — 4 tests: the shipped `apps/web/app/tokens.css` meets 4.5:1 text and 3:1 control
  ratios in all 15 pairs in both themes, a deliberately poor fixture fails all 30 pairs with the pair name,
  colours and ratio in the message, and a patched accent is reported with its honest ratio.
- `pnpm exec vitest run apps/web/src/theme` → PASS — 3 files, 19 tests. The regression that found the parser bug:
  `extractBlock` sliced from the selector rather than the opening brace, so the first declaration of a block was
  silently dropped; the reader now anchors on the brace and covers a `:root` block whose first line is a token.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors (Next typegen included).
- `pnpm lint` → PASS — zero findings; Prettier clean on the new files.
- `pnpm test` → PASS — 35 files, 231 tests (19 new).
- `pnpm build` → PASS — Next.js 16.5.0 (Turbopack); the emitted stylesheet contains the light and dark token
  blocks and `var(--paper)` references, proving Tailwind v4 compiled through `@tailwindcss/postcss`.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 154 tracked text files scanned.

Post-release CI fix (2026-12-08):

- Reproduced in a clean clone (`git clone` of the repo, no `node_modules`) → FAIL — `pnpm install
  --frozen-lockfile` exits 1 with `ERR_PNPM_IGNORED_BUILDS: esbuild@0.18.20, esbuild@0.25.12, esbuild@0.28.2`.
- pnpm 11.9.0 source (`dist/pnpm.mjs`) → NOTE — the build policy reads `allowBuilds` only;
  `onlyBuiltDependencies` is listed under `MIGRATED_PNPM_FIELD_KEYS` and is not consulted.
- After `allowBuilds: {esbuild: true}` alone → FAIL — `esbuild@0.28.2` postinstall:
  `Expected "0.28.2" but got "0.25.12"`; the lockfile had `snapshots: esbuild@0.28.2: {}` with no
  `@esbuild/*` optional dependencies, so the postinstall resolved the hoisted `0.25.12` platform package.
- Registry check → NOTE — `pnpm view esbuild@0.28.2 optionalDependencies` lists all 26 platform packages, so the
  metadata is fine and the empty snapshot is a pnpm resolution defect for the peer-provided copy.
- Declaring `esbuild@0.28.2` as a root devDependency → PASS — pnpm records the platform optional dependencies and
  the postinstall succeeds; a from-scratch re-resolution was rejected because it also bumped five unrelated
  transitive packages, so the existing lockfile was kept and only the esbuild graph was added.
- Clean clone + cold store (`--store-dir` on an empty directory), exact committed `pnpm-lock.yaml` →
  `pnpm install --frozen-lockfile` PASS — all three esbuild postinstalls `Done`, exit 0; then `pnpm typecheck`
  PASS, `pnpm lint` PASS, `pnpm test` PASS (32 files, 212 tests).
- CI run `48115224041` (`main@67e4c6f`) → PASS — install, typecheck, lint, 212 tests, build, live `db:ping`
  against `pgvector/pgvector:pg16` and the gitleaks scan; this supersedes the red run `48109104043` on
  `adebe49`.
- Local gate on the same tree → PASS — `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`,
  `pnpm test` (212 tests), `pnpm build`, `pnpm db:ping` and `pnpm prepush:check`.
- Release tag → NOTE — `v0.1.0` stays on the Phase 1 merge `adebe49` (its CI run `48109104043` failed on the
  install step); `v0.1.1` marks the green commit so the current release tag has a passing gate, and no pushed
  history was rewritten.

Phase 1 phase-end (2026-12-08):

- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm lint` → PASS — zero findings.
- `pnpm test` → PASS — 32 files, 212 tests.
- `pnpm build` → PASS — Next.js 16.5.0 (Turbopack), `/` and `/_not-found` static.
- `pnpm db:ping` → PASS — PostgreSQL 18.7, `pg_trgm` and `vector` available; no value printed.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, tracked text scanned.

Phase 1 offline end-to-end (2026-12-08):

- `pnpm exec vitest run packages/pipeline/src/e2e` → PASS — 6 tests: a fully proven annual award is accepted and
  projected; a near title lands in the review band with the matched slug; a partly proven one-time award is
  accepted with `amount_min, amount_max, currency` nulled and closes; a repeated page is a canonical-URL
  duplicate; an existing catalogue entry is a fingerprint duplicate; the summary counts match.
- `pnpm pipeline extract --document …/global.html --candidates … --url https://example.org/scholarships/global
  --source example-source --today 2027-06-30` → PASS — 1 accepted, confidence `0.800`, status `expected`,
  cycles `2027-01-15 → 2028-01-15`, exit 0.
- Same command with the partial page URL → PASS — 1 rejected, `eligibility.levels has no verbatim evidence`, exit 0.
- `pnpm pipeline sources` → PASS — 3 sources enabled, 0 pending, all `approved`.
- `pnpm pipeline --help` → PASS — all seven commands listed; no command marked pending.

Phase 1 rollover (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 24 files, 154 tests (22 new).
- `pnpm pipeline rollover --dataset packages/db/seeds/scholarships.json --today 2026-12-08` → PASS — 22 unchanged,
  0 cycles; every stated deadline is still in the future or absent.
- Same command with `--today 2027-06-30` → PASS — 18 unchanged, 4 projected, 8 cycles; InterMaths (2028-02-17),
  Türkiye Bursları (2028-02-20), Eiffel (2028-01-06) and Commonwealth Shared (2027-12-08) close their past cycle
  and draft the successor; the seed records keep their original `next_deadline`.

Phase 1 verification scoring (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 22 files, 133 tests (8 new).
- `pnpm pipeline verify` with full evidence → PASS — `verified`, confidence `0.800 (high)`, nothing removed, exit 0.
- Same command without amount evidence → PASS — `extracted`, `0.500 (medium)`, removed
  `amount_min, amount_max, currency`, exit 0.
- Same command without level evidence → PASS — `rejected`, event notes the missing `eligibility.levels` proof,
  exit 1.

Phase 1 dedupe (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 21 files, 125 tests (20 new).
- Dedupe cases → PASS — tracking parameters and fragments collapse to one canonical URL; case, punctuation and
  diacritics collapse to one fingerprint; a near title queues a schema-valid review item; a high similarity is a
  duplicate; unrelated awards stay new; ties keep the first match; nonsense thresholds are rejected.

Phase 1 normalizers (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 18 files, 105 tests (38 new).
- Committed reference seeds → PASS — the 249-country seed resolves `United Kingdom`, `United States`, `Germany`,
  `India`, `Republic of Korea` and `Japan`; the ROR subset resolves Edinburgh and Oxford; all 11 ISCED-F broad
  codes exist and every synonym points at one.

Phase 1 extractor and verifier (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 11 files, 67 tests (18 new).
- Verifier cases → PASS — verbatim claims kept; missing, non-verbatim, wrong-number and wrong-currency claims
  nulled with their evidence; an unproven eligibility list emptied; an unproven study level rejects the candidate;
  empty page text rejects it; line wrapping still matches.

Phase 1 parsers (2026-12-07):

- `pnpm exec vitest run packages/pipeline` → PASS — 8 files, 49 tests (21 new).
- `pnpm pipeline parse` on the JSON-LD fixture → PASS — 2 blocks, 1 invalid block reported, 1 scholarship node.
- `pnpm pipeline parse` on the RSS fixture → PASS — RSS 2.0, 2 items, channel title with entities decoded.
- Live documents → NOTE — EACEA carries JSON-LD but no `Scholarship` node; Edinburgh carries none and is not a
  feed, so individual awards need link-following.

Phase 1 fetcher (2026-12-07):

- `pnpm pipeline crawl` on all three sources → PASS — HTTP 200 with SHA-256 `ba0861…` (EACEA), `e1ce42…` (DAAD,
  2 s delay, robots 404 means allow) and `9875f4…` (Edinburgh, weak ETag; 200 despite `If-None-Match`).
- `pnpm exec vitest run packages/pipeline` → PASS — 28 tests.

Phase 1 source registry (2026-12-07):

- robots.txt and ToS readings → NOTE — EACEA and Edinburgh allow the scholarship pages; DAAD's main host sets
  `Crawl-delay: 2` and `Disallow: /*?*`, so the database is registered on `www2.daad.de` only.
- `pnpm pipeline sources` → PASS — 3 sources, 0 enabled, 3 pending at the time; later approved and enabled.
- `pnpm exec vitest run packages/pipeline` → PASS — 10 tests.

Phase 1 dataset growth (2026-12-07):

- 13 official pages fetched with robots checks and ≥1 s per host; four drafts recovered and five records added
  (Commonwealth Shared, ADB-Japan, DAAD Master Studies, DAAD STEM, DAAD Doctoral).
- `pnpm db:seed:validate` → PASS — 22 of 33 drafts promoted (hs 1, ug 3, pg 11, phd 7); 11 dropped: 6 state no
  `effort`, 3 sites return HTTP 403, 2 pages state no level.
- `pnpm db:seed:scholarships` → PASS — 22 scholarships, 22 eligibility rows, 159 evidence rows, 4 institution
  links; identical counts on a second run.

Phase 1 pipeline CLI (2026-12-07):

- `pnpm pipeline report --dataset packages/db/seeds/scholarships.json` → PASS — 22 records, facet counts and
  completeness (14 of 22 amounts, 4 of 22 deadlines); `--json` is machine-readable.
- `pnpm exec vitest run packages/pipeline` → PASS — 55 tests.

Phase 1 start (2026-12-06):

- `pnpm db:ping` → PASS — PostgreSQL 18.7, `pg_trgm` and `vector` available.
- `pnpm --filter @bursary/schema build` and `typecheck` → PASS; `vitest` 2 files, 20 tests; ESLint clean.
- `pnpm --filter @bursary/db typecheck` and `db:generate` → PASS; `pnpm db:reset` → PASS, 20 tables and
  64 indexes with `pg_trgm` + `vector`; schema probe round-trip passed.
- `pnpm db:seed:taxonomy` → PASS (twice, idempotent); `pnpm db:seed:validate` → PASS (honest partial: 13 of 28);
  93 unproven fields nulled; `pnpm db:seed:scholarships` → PASS (13 records, 95 evidence rows, 0 orphans).
- `pnpm typecheck` / `pnpm lint` / `pnpm test` → PASS — 5 projects, 0 findings, 32 tests.

Phase 0 → see `## Archive`.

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
- Playwright 1.65.2 expects Chromium 1255 while the local cache holds 1254, so the committed suite cannot run
  until P2-T14 installs the matching browsers; P2-T08's browser checks drove the 1.65.2 API against the cached
  headless shell via `executablePath`. Docker is absent, so compose is untested locally.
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

## Environment Notes

- Windows 11 (10.0.26300), Node v22.22.3, pnpm 11.9.0, git 2.54.0, gh 2.94.0.
- Next 16 requires `next typegen` before `tsc`; the web typecheck script does this.
- Dev database: Neon free-tier Postgres; `DATABASE_URL` is read from the environment or `.env`.
- CI: `.github/workflows/ci.yml` runs the gate with `pgvector/pgvector:pg16` and gitleaks.

## Archive

Phase 0 completed tasks (2026-12-05):

- [x] P0-T01 state files and boot protocol — commit `d45e132`
- [x] P0-T02 repository init and public-repo safety scaffolding — commit `3cdd974`
- [x] P0-T03 pnpm workspace scaffold — commit `e97c812`
- [x] P0-T04 ESLint, Prettier, Vitest and Playwright tooling — commit `0bfe777`
- [x] P0-T05 Postgres paths and `db:ping` — commit `c573166`; `db:ping` was blocked until `.env` existed
- [x] P0-T06 CI, gitleaks and pre-push safety check — commit `ec8d70a`
- [x] P0-T07 README, setup guide, verification sweep, tag `v0.0.0`

Phase 0 final sweep (2026-12-05):

- `pnpm install --frozen-lockfile`, `typecheck`, `lint`, `test` (2 files, 5 tests), `build`, `prepush:check` and
  `playwright test --list` → PASS; `docker -v` → BLOCKED (Docker absent); `db:ping` → BLOCKED (no `.env` at the
  time).
- Repo-local identity → PASS — `227294265+archanagaur175-glitch@users.noreply.github.com`; global config untouched.
- CI run `47480384638` → FAIL (tooling) — gitleaks built `d45e132^..bd093e6` for the first push and the first
  commit has no parent; it scanned 0 bytes and reported no leaks. CI rerun `47480555088` → PASS — install,
  typecheck, lint, 5 tests, build, live `db:ping` against `pgvector/pgvector:pg16` and a secret scan. This is the
  authoritative Phase 0 CI result.
- Bootstrap commits were made on `main` before `phase/0-setup` existed; no history was rewritten.
