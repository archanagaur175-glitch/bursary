# STATUS (last updated: 2026-12-08T16:36:29Z)

## Active

- Phase: 1 — Core schema, seed and sourcing pipeline | Gate state: **Phase 1 in progress**
- Current task: P1-T15 complete — the offline extract → verify → dedupe → rollover chain, with all three approved
  sources enabled.
- Next Action (single concrete step): start P1-T16 — run the phase-end gate, merge
  `phase/1-schema-pipeline` into `main`, tag `v0.1.0`, push, then STOP for `CONTINUE: PHASE 2`.
- Resume Snapshot: `main` is at `68b902b` (tag `v0.0.0`); work happens on `phase/1-schema-pipeline`.
  `pnpm db:ping` PASSES against Neon; `pnpm db:reset` applies 20 tables and 64 indexes;
  `pnpm db:seed:taxonomy` loads 249 countries, 11 ISCED-F broad fields and 8 ROR institutions;
  `pnpm db:seed:validate` promotes 22 of 33 drafts and `pnpm db:seed:scholarships` loads them
  (22 scholarships, 159 evidence rows). `pnpm pipeline report` summarises the dataset, `pnpm pipeline sources`
  lists three enabled sources, `pnpm pipeline crawl --source <slug>` fetches the entry page with robots
  checks, a 1–2 s per-host delay, `If-None-Match`/`If-Modified-Since` and a SHA-256 content hash, and
  `pnpm pipeline parse --file <path>` reports the JSON-LD types and feed items in a cached document. The
  extractor boundary and `verifyExtraction` null every claim the page does not prove, the normalizers produce ISO
  codes and canonical values, `dedupeCandidate` returns duplicate, review or new, `pnpm pipeline verify`
  scores confidence and emits a schema-valid verification event, `pnpm pipeline rollover` closes passed
  deadlines and drafts projected cycles without rewriting the stated deadline, and `pnpm pipeline extract`
  runs the whole chain on a cached page and its candidates. Crawl state and cached page text live in the
  git-ignored `packages/pipeline/var/`.

## Completed (newest first)

- [x] P1-T15 Offline end-to-end — `e2e/run.ts` (`runEndToEnd` runs extractor → `verifyAndScore` → `dedupeCandidate`
  → `rolloverRecord`, accepting only new verified records and queueing near-duplicates) plus an `extract` CLI
  command and committed fixtures under `packages/pipeline/fixtures/e2e/`; 6 unit tests cover accept, review,
  partially proven accept, repeated page, existing-catalogue duplicate and the summary; the CLI ran a verified
  award with two cycles and a rejected candidate with no level proof. `pnpm pipeline sources` still shows the
  three human-approved sources enabled — committed with this state update
- [x] P1-T14 Rollover — `rollover/status.ts` (status machine: unverified untouched, a passed deadline closes
  and projects the next `annual`/`biannual` cycle with `projected = true`, stale witnesses advance to the first
  future date, month-end clamping, no projection for `one_time`/`rolling`/`unknown`) and `rollover/job.ts`
  (`rolloverDataset` returns updated records, changes, cycle drafts and a summary); a `rollover` CLI command with
  `--today`, `--out` and `--cycles`; 22 new unit tests and two CLI runs against the seed dataset — committed
  with this state update
- [x] P1-T13 Verification and confidence — `verify/scoring.ts` (`verifyAndScore` combines 60% proven-claim
  coverage with 40% extractor confidence, maps the result to `verified|extracted|rejected` and emits a
  `verificationEventSchema` record) plus a `verify` CLI command; command implementations moved to
  `commands/` so `cli.ts` stays small; 8 new unit tests and three CLI runs — committed with this state update
- [x] P1-T12 Dedupe — `dedupe/canonical.ts` (https URL, tracking-free query, fingerprint), `dedupe/trigram.ts`
  (Jaccard over padded trigrams), `dedupe/dedupe.ts` (`dedupeCandidate`: URL and fingerprint duplicates, a trigram
  review band that emits a schema-valid `duplicate` review item, ties to the first match); 20 new unit tests —
  committed with this state update
- [x] P1-T11 Normalizers — `normalize/key.ts` (diacritic-free keys and collision-safe lookup), `currency.ts`
  (ISO 4217 from symbols, words and codes), `country.ts` (alpha-2/alpha-3, ISO names, token order and short
  forms), `institution.ts` (ROR names), `discipline.ts` (11 ISCED-F broad fields plus explicit synonyms),
  `dates.ts` (ISO, written and numeric dates with real-date validation) and `effort.ts` (D013 keyword
  classification); 38 new unit tests, including the committed reference seeds — committed with this state update
- [x] P1-T10 Extractor and verifier — `extract/types.ts` (`ExtractInput`, `Extractor`), `extract/mock.ts`
  (`MockExtractor`, the only extractor under CR-5), `verify/page-text.ts` (visible text), `verify/claims.ts`
  (number and currency claims) and `verify/evidence.ts` (`verifyExtraction` nulls unproven claims and rejects a
  candidate without a level proof); 18 new unit tests — committed with this state update
- [x] P1-T09 Parsers — `parse/jsonld.ts` (block extraction, `@graph` flattening, type matching, invalid-block
  reporting), `parse/rss.ts` (RSS 2.0 and Atom, CDATA, entities, categories) and `parse/inspect.ts` plus a
  `parse` CLI command; fixtures and 21 new unit tests — committed with this state update
- [x] P1-T08 Fetcher — `fetch/robots.ts`, `fetch/document.ts`, `fetch/state.ts` and a `crawl` CLI command; tests
  cover wildcard robots rules, crawl delay, 304 revalidation, binary bodies and a blocked path — commit `1608580`
- [x] P1-T07 Source registry — `sources.seed.yaml` (Erasmus Mundus, DAAD, Edinburgh), YAML loader validating with the
  shared schema and a `sources` CLI command — commit `d73b50d`; **human sign-off recorded 2026-12-07** and all
  three sources enabled
- [x] P1-T06 Pipeline CLI skeleton and `report` — `crawl|extract|verify|rollover` refuse to run until their tasks,
  `report` validates a seed dataset and prints facet counts and completeness — commit `3e43917`
- [x] P1-T05b Dataset growth (CR-10 "do it now") — recovered InterMaths, Chevening, France Excellence Eiffel and
  Gates Cambridge (PhD); added Commonwealth Shared, ADB-Japan, DAAD Master Studies, DAAD STEM and DAAD Doctoral
  records from pages fetched in this session; 22 of 33 drafts promoted and loaded — commit `3b52758`
  *(still below the 60 target; pipeline growth continues)*
- [x] P1-T05a Seed validation pipeline — robots-aware fetch, HTML text, evidence audit with numeric check,
  unproven fields nulled, 13 of 28 drafts promoted and loaded — commit `bd96d33`
- [x] P1-T04 Taxonomy seeds — ISO 3166 (249), ISCED-F broad fields (11), ROR subset (8) with Zod-validated idempotent loader — commit `d5d18dc`
- [x] P1-T02/T03 Drizzle schema and migrations — 20 tables, 64 indexes, reset verified on Neon — commit `4a94196`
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
- ROR v2 API → NOTE — `items[].name` is gone; display name is `names[]` with `types: ["ror_display"]`,
  country is `locations[0].geonames_details.country_code`, website is `links[]` type `website`. The query
  parameter does not reduce `number_of_results`, but relevance ordering puts the intended organisation first.
- Country seed → PASS — 249 rows from the lukes/ISO-3166 dataset; IN/GB/DE checked by hand.
- `pnpm db:seed:taxonomy` → PASS — validated 249 countries, 11 disciplines, 8 institutions; database rows match.
- `pnpm db:seed:taxonomy` (second run) → PASS — same counts, so the loader is idempotent.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 6 files, 32 tests.
- `pnpm lint` → PASS — zero findings.
- `pnpm db:seed:validate` → PASS (honest partial) — 28 drafts fetched (robots checked, ≥1s per host),
  13 promoted, 15 dropped: 9 have no `effort`, 3 returned HTTP 403 (Oxford, Melbourne, Monash),
  3 had a 200 page that never states the study level.
- Evidence work → NOTE — 93 unproven fields were nulled across the 13 promoted records; a declared amount
  is kept only when its snippet also states the currency, and a numeric claim must appear in its snippet
  (a mismatch nulls the value).
- `pnpm db:seed:scholarships` → PASS — 13 scholarships, 13 eligibility rows, 95 evidence rows,
  4 linked institutions, 0 orphan evidence.
- `pnpm db:seed:scholarships` (second run) → PASS — identical counts, so the loader is idempotent.
- `pnpm exec vitest run packages/db` → PASS — 23 tests (taxonomy, schema, sanitisation, robots, identity).

Phase 1 dataset growth (2026-12-07):

- Research fetches → PASS — 13 pages fetched with robots checks and ≥1s per host (Gates how-to-apply, Swiss SERI,
  Vanier, KAIST, Cambridge Trust, UCL, Imperial, Edinburgh, Nottingham, Bristol, A*STAR, ADB-Japan, World Bank,
  AKDN, Commonwealth Shared, three DAAD detail pages). Only pages that state a level, amount or deadline were used.
- Draft recovery → PASS — InterMaths and Chevening level snippets replaced with verbatim page text; Eiffel effort
  set to `no_essay` because the page says only French institutions submit applications; Gates PhD level fixed.
- New records → PASS — Commonwealth Shared (GBP 1,712/2,000 per month, 2026-12-08), ADB-Japan (130 awards,
  age ≤ 35), DAAD Master Studies (EUR 992/month), DAAD STEM (EUR 992/month) and DAAD Doctoral (EUR 1,400/month).
- `snippetStatesNumber` → FIX — accepts the `1, 712` grouping used on the Commonwealth Shared page; unit tests added.
- `pnpm db:seed:validate` → PASS — 22 of 33 drafts promoted (hs 1, ug 3, pg 11, phd 7); 11 dropped:
  6 have no stated `effort`, 3 provider sites return HTTP 403 (Oxford, Melbourne, Monash), 2 pages do not state
  the study level (i-MESC, NL Scholarship).
- `pnpm db:seed:scholarships` → PASS — 22 scholarships, 22 eligibility rows, 159 evidence rows, 4 institution links.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 7 files, 52 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 pipeline CLI (2026-12-07):

- `pnpm --filter @bursary/pipeline build` → PASS — `dist/cli.js` and declarations emitted.
- `pnpm pipeline --help` → PASS — lists all five commands and the `report` options.
- `pnpm pipeline report --dataset packages/db/seeds/scholarships.json` → PASS — 22 records; level, award type,
  effort and currency counts plus amount/deadline completeness (14 of 22 amounts, 4 of 22 deadlines).
- `pnpm pipeline report --dataset … --json` → PASS — machine-readable summary.
- `pnpm pipeline crawl` → REFUSED (exit 2) — reports that the fetcher lands in P1-T08; no crawl was attempted.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 8 files, 55 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 source registry (2026-12-07):

- `robots.txt` fetches → PASS — EACEA and Edinburgh serve the Drupal default file (core, profiles, admin, search
  and user paths disallowed; scholarship pages allowed, no Crawl-delay). `www2.daad.de/robots.txt` returns HTTP 404;
  the main `www.daad.de` file sets `Crawl-delay: 2` and `Disallow: /*?*`, so the database is registered on
  `www2.daad.de` only and still uses a 2 s delay.
- ToS reads → NOTE — EU legal notice licenses EU-owned content under CC BY 4.0 with credit. DAAD imprint asserts
  copyright over all texts and has no automated-access clause. Edinburgh terms allow private viewing but require
  permission to store or reproduce content.
- `pnpm --filter @bursary/pipeline build` → PASS — `sources.seed.yaml` is read from the package root.
- `pnpm pipeline sources` → PASS — 3 sources, 0 enabled, 3 pending sign-off; YAML loader validated the file.
- `pnpm pipeline sources --json` → PASS — machine-readable registry plus summary.
- `pnpm exec vitest run packages/pipeline` → PASS — 10 tests (loader, enable-without-approval, duplicate slugs,
  rate limit, summary, formatting).
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 9 files, 62 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 offline end-to-end (2026-12-08):

- `pnpm exec vitest run packages/pipeline/src/e2e` → PASS — 6 tests on committed fixtures: a fully proven annual
  award is accepted and projected, a near title lands in the review band with the matched slug, a partly proven
  one-time award is accepted with `amount_min, amount_max, currency` nulled and closes, a repeated page is a
  canonical-URL duplicate, an existing catalogue entry is a fingerprint duplicate, and the summary counts match.
- `pnpm pipeline extract --document packages/pipeline/fixtures/e2e/global.html --candidates … --url
  https://example.org/scholarships/global --source example-source --today 2027-06-30` → PASS — 1 accepted,
  confidence `0.800`, status `expected`, cycles `2027-01-15 → 2028-01-15`, exit 0.
- Same command against the partial page URL with the global document → PASS — 1 rejected,
  `eligibility.levels has no verbatim evidence`, 0 cycles, exit 0.
- `pnpm pipeline sources` → PASS — 3 sources enabled, 0 pending sign-off, all `approved`.
- `pnpm pipeline --help` → PASS — all six commands listed; no command is marked pending.
- `pnpm --filter @bursary/pipeline build` → PASS.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 32 files, 212 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 rollover (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 24 files, 154 tests (22 new for the status machine, date
  projection and the job).
- `pnpm pipeline rollover --dataset packages/db/seeds/scholarships.json --today 2026-12-08 --out … --cycles …`
  → PASS — 22 unchanged, 0 cycles; the stated deadlines are all still in the future or absent.
- Same command with `--today 2027-06-30` → PASS — 18 unchanged, 4 projected, 8 cycles; InterMaths (2028-02-17),
  Türkiye Bursları (2028-02-20), Eiffel (2028-01-06) and Commonwealth Shared (2027-12-08) close their past cycle
  and draft the projected successor; the seed records keep their original `next_deadline`.
- `pnpm pipeline --help` → PASS — lists `rollover` and no longer calls it pending.
- `pnpm --filter @bursary/pipeline build` → PASS.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 31 files, 206 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 verification scoring (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 22 files, 133 tests (8 new for scoring and events).
- `pnpm pipeline verify --extraction … --page … --source example-source --checked-at 2026-12-08T16:25:00Z
  --http-status 200 --content-hash <64 hex>` → PASS — outcome `verified`, confidence `0.800 (high)`, no claims
  removed, exit 0.
- Same command with the amount evidence deleted → PASS — outcome `extracted`, confidence `0.500 (medium)`,
  removed `amount_min, amount_max, currency`, exit 0.
- Same command with the level evidence deleted → PASS — outcome `rejected`, event notes the missing
  `eligibility.levels` proof, exit 1.
- `pnpm --filter @bursary/pipeline build` → PASS.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 29 files, 185 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 dedupe (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 21 files, 125 tests (20 new for canonical URLs, fingerprints,
  trigrams and duplicate screening).
- Dedupe cases → PASS — tracking parameters and fragments collapse to one canonical URL; case, punctuation and
  diacritics collapse to one fingerprint; a near title lands in the review band and emits a schema-valid
  `duplicate` review item with the similarity in its payload; a high similarity becomes a duplicate; unrelated
  awards stay new; ties keep the first match; nonsense thresholds are rejected.
- `pnpm --filter @bursary/pipeline build` → PASS.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 28 files, 177 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 normalizers (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 18 files, 105 tests (38 new for the six normalisers and the
  reference seeds).
- Committed reference seeds → PASS — the 249-country seed resolves `United Kingdom`, `United States`, `Germany`,
  `India`, `Republic of Korea` and `Japan`; the ROR subset resolves Edinburgh and Oxford; all 11 ISCED-F broad
  codes exist and every synonym points at one.
- `pnpm --filter @bursary/pipeline build` → PASS.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 25 files, 157 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 extractor and verifier (2026-12-08):

- `pnpm exec vitest run packages/pipeline` → PASS — 11 files, 67 tests (18 new for the mock extractor, page text
  and evidence verifier).
- Verifier cases → PASS — verbatim claims kept; missing, non-verbatim, wrong-number and wrong-currency claims
  nulled with their evidence; an unproven eligibility list emptied; an unproven study level rejects the candidate;
  empty page text rejects it; line wrapping still matches.
- `pnpm --filter @bursary/pipeline build` → PASS.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 18 files, 119 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 parsers (2026-12-07):

- `pnpm exec vitest run packages/pipeline` → PASS — 8 files, 49 tests (21 new for JSON-LD, RSS and inspection).
- `pnpm pipeline parse --file packages/pipeline/fixtures/jsonld/catalogue-page.html` → PASS — 2 blocks,
  1 invalid block reported, 1 scholarship node, types include `Scholarship` and `EducationalOccupationalProgram`.
- `pnpm pipeline parse --file packages/pipeline/fixtures/rss/scholarships.xml` → PASS — RSS 2.0, 2 items,
  channel title `Example scholarships & funding`.
- Live documents → NOTE — the EACEA entry page carries 2 valid JSON-LD blocks (BreadcrumbList, CreativeWork,
  DefinedTerm, DefinedTermSet, GovernmentOrganization, ListItem, PropertyValue) and no `Scholarship` node; the
  Edinburgh entry page carries none and is not a feed. Discovery of individual award pages therefore still needs
  the link-following extractor (P1-T10/T15).
- `pnpm --filter @bursary/pipeline build` → PASS.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 15 files, 101 tests.
- `pnpm lint` → PASS — zero findings.

Phase 1 fetcher (2026-12-07):

- `pnpm pipeline crawl --source erasmus-mundus-catalogue` → PASS — HTTP 200, SHA-256 `ba0861…`; a second run
  returned 200 with the same hash because the server sends no validators.
- `pnpm pipeline crawl --source daad-scholarship-database` → PASS — robots.txt HTTP 404 means allow, HTTP 200,
  SHA-256 `e1ce42…`, 2 s delay honoured.
- `pnpm pipeline crawl --source edinburgh-student-funding` → PASS — HTTP 200, SHA-256 `9875f4…`, weak ETag stored;
  the second run sent `If-None-Match` and still got 200 with the same hash.
- `pnpm exec vitest run packages/pipeline` → PASS — 28 tests.
- `pnpm typecheck` → PASS — 5 workspace projects, zero errors.
- `pnpm test` → PASS — 12 files, 80 tests.
- `pnpm lint` → PASS — zero findings.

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
- Sources: the human approved all three on 2026-12-07 in response to the findings table. The sign-off is recorded
  in `sources.seed.yaml` with `approved_by` and `approved_at`; no further approval is outstanding.
- Seed dataset: 22 verified records are loaded against a plan target of 60. The remaining gaps are sources that
  block automated fetches (Oxford, Melbourne, Monash return HTTP 403), pages that never state an application
  `effort` (AISL, ASSIST, i-MESC, NL Scholarship, Inlaks, Fulbright-Nehru, MEXT research students), and pages
  without a stated level. These stay dropped rather than guessed; the pipeline and later research passes are the
  growth path (CR-10 option A).
- `yaml` parser for `sources.seed.yaml` — CR-9 approved and implemented.

## Change Requests (pending / approved / rejected)

- CR-10 (approved, option A, 2026-12-06) — Phase 1 seed dataset count. The approved plan targets 60 verified
  scholarships; in-session validation of the 28 drafts on hand yielded 13 records whose amounts, deadlines and
  levels are evidenced on a page fetched that day. The human accepted the honest baseline and asked for the
  dataset growth to happen now rather than later. The 2026-12-07 growth pass recovered four drafts and added five
  new records from fresh official pages, so 22 verified records are loaded; the pipeline remains the long-term
  growth path to 60.
- CR-9 (approved, 2026-12-06) — add `yaml@2.9.1` as a direct dependency of `@bursary/pipeline` for
  `sources.seed.yaml`; the package was already in the lockfile as a transitive dependency.
- CR-1 … CR-8 — approved 2026-12-05; summaries in `DECISIONS.md`.
- Process note: the bootstrap commits were made on `main` before `phase/0-setup` existed. No history
  was rewritten. Phase 1 onward follows `phase/<n>-<slug>` → merge → tag → push.

## Known Issues / Tech Debt

- Playwright browsers are not installed locally; only test discovery has run.
- Docker is not installed on the development machine; compose remains untested locally.
- GitHub Actions v4 majors emit a Node 20 deprecation warning (non-fatal); upgrade in a maintenance task.
- gitleaks-action cannot scan a brand-new repository's very first push; subsequent pushes scan normally.
- Subagent research output is untrusted input: every seed record must pass schema, evidence and URL
  liveness validation before it can be loaded. `packages/db/seeds/research/` stays untracked until then.
- The pipeline CLI implements seven commands: `report`, `sources`, a single-document `crawl`, `parse`,
  `verify`, `rollover` and the offline `extract` chain.
- Verification events are constructed and validated but not written to Postgres yet; the scheduled crawl that
  persists events lands with the Phase 4 cron task.
- The approved entry pages carry no scholarship JSON-LD, so JSON-LD and RSS parsing alone do not discover
  awards; real discovery still needs the link-following extractor or the DAAD data file before a scheduled crawl.
- The offline chain accepts only records the `MockExtractor` replays for a known URL; it proves the wiring,
  not extraction quality.
- EACEA sends no `ETag`/`Last-Modified` and Edinburgh answers `200` despite `If-None-Match`; the fetcher still
  hashes every body, so change detection works but those hosts save no bandwidth.
- robots.txt parsing exists twice: `packages/db/src/seed/fetch.ts` for one-off seed verification and
  `packages/pipeline/src/fetch/robots.ts` for the pipeline. Currency and number claim checks are likewise in
  `packages/db/src/seed/validate.ts` and `packages/pipeline/src/verify/claims.ts`. Consolidate both when the seed
  scripts retire.
- The evidence verifier and scorer run end to end, but the verification event is not yet written to Postgres;
  that waits for the Phase 4 cron task.
- Normaliser choices that a page can contradict: bare `$` is USD, bare `¥` is JPY, ambiguous numeric dates are
  day-first, and the country short-form list is small. Each returns a documented code, while anything genuinely
  ambiguous (for example `kr`) returns null and stays unknown.
- Dedupe trigrams are a local Jaccard approximation of Postgres `pg_trgm`; the review band is a screening
  signal. Review items are built and validated but not yet written to `review_queue`, and the thresholds
  (`0.9` duplicate, `0.55` review) are provisional until real duplicates are observed.
- Crawl state is a local JSON file until the `source_documents` writes land; it is git-ignored and not shared
  between machines.
- Rollover drafts cycles but does not write `scholarship_cycles` or update `scholarships` rows; the status
  machine is proven offline only. A projected cycle is recorded with `projected = true` and
  `status = 'expected'`, and the record's stated `next_deadline` is never replaced by a projection.

## Environment Notes

- Windows 11 (10.0.26300), Node v22.22.3, pnpm 11.9.0, git 2.54.0, gh 2.94.0.
- Next 16 requires `next typegen` before `tsc`; the web typecheck script does this.
- Dev database: Neon free-tier Postgres; `DATABASE_URL` is read from the environment or `.env`.
- CI: `.github/workflows/ci.yml` runs the gate with `pgvector/pgvector:pg16` and gitleaks.
