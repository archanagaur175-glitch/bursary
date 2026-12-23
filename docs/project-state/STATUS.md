# STATUS (last updated: 2026-12-23T18:30:00Z)

## Active

- Phase: CR-17 approved (2026-12-19) — catalogue expansion to **2,000** live awards, US first then global;
  `v1.1.0` is the released baseline (78 live awards).
- Current task: CR-17 step 8 in progress — **US Wave 1 complete** (2026-12-23): all 15 signed-off US hosts
  were crawled in three batches plus a targeted HESC/MHEC reload after extraction guards. The live catalogue
  is **186** awards (22 seed + 35 Edinburgh + 21 DAAD + 108 US) and `review list --status pending` is empty
  (3 review candidates approved/published; base NSF INTERN DCL merged into the existing INTERN Program row).
  Global-wave source research is delivered in `docs/cr-17-global-sources.md` (pending human sign-off): Wave 1
  recommends **G-01** `internationalscholarships.dhet.gov.za`, **G-02** `oead.at`, **G-03**
  `www.educanada.ca` (conditional on terms wording) and **G-04** `cscuk.fcdo.gov.uk` (conditional on
  all-rights-reserved acceptance); `www.studyintaiwan.org` is excluded (copyright prohibits reuse). The gap
  to 2,000 is **1,814** awards; Wave 1 yield is tens, so reaching 2,000 needs a university/broader official
  provider wave with per-host research and human robots/ToS sign-off before any new host is enabled.
- Next Action: obtain human sign-off for G-01…G-04 and scope direction (university/broader official-provider
  wave) to close the 1,814 gap; step 9 (perf re-measure) and step 10 (full release gate, merge, tag) remain.
  Do not enable unsigned hosts.
- Resume Snapshot: branch `cr/17-catalogue-expansion`; D071 extraction fixes + step-8 final state and global
  research doc committed. CR-17 approved; D064–D072 record contracts, policy, generic reader, review option B,
  crawl scale, US enablement, redirect robots, live extraction guards and global research findings. Neon:
  8 migrations, **186** live awards, **0** pending `review_queue` rows; 18 approved sources (3 original + 15
  US); excluded and unsigned hosts still disabled.

## CR-17 tasks

- [x] 1. Record CR-17 approved and task list.
- [x] 2. Contracts + migration: nullable `scholarships.effort`, nullable `scholarships.value_text` (stated
      non-numeric value with evidence); schema types and tests.
- [x] 3. Policy in verifier/extractors: eligibility levels still strictly required; effort optional but
      preferred/prioritised; any stated value (numeric or text) accepted with verbatim snippet.
- [x] 4. `parse5` dependency + generic evidence-backed HTML reader with per-host configs and registry routing.
- [x] 5. Review workflow option B: auto-publish clear-new, auto-merge identity matches with audit record,
      uncertain → queue; approving a queued candidate publishes it; cross-source rules.
- [x] 6. Scale operations: raise per-source caps, shard crawls across jobs, keep ≥1 s/host and robots checks.
- [x] 7. US source research: robots.txt/ToS findings table for human sign-off (no host enabled before);
      findings delivered in `docs/cr-17-us-sources.md`; all 15 Wave 1 hosts approved 2026-12-20.
- [ ] 8. Enable signed-off US hosts, run batches, resolve queue, repeat global waves until ≥2,000 live.
      _(US Wave 1 complete 2026-12-23: 15 signed-off US hosts crawled, catalogue **186** live (108 US),
      review queue pending 0; D071 extraction fixes committed. Global research delivered 2026-12-23 in
      `docs/cr-17-global-sources.md` — G-01…G-04 pending human sign-off, excluded/deferred/blocked hosts
      stay disabled; reaching 2,000 needs an approved university/broader official-provider wave.)_
- [ ] 9. Re-measure search/matches/tracker/sitemap/OG at 2,000+ rows and tune.
- [ ] 10. Full gate, merge, tag.

## Completed (newest first)

- [x] CR-17 step 8 (global-wave source research) — robots.txt/ToS findings delivered for human sign-off
  (2026-12-23) — docs-only research pass over 43 national portal/agency seeds, 38 entry pages, 26 portal terms
  and listing pages, and a 221-host university scan (robots + home for all; listings and at most 2 sampled
  detail pages per host). `docs/cr-17-global-sources.md` records method, global conditions and dispositions:
  Wave 1 recommends **G-01** `internationalscholarships.dhet.gov.za` (robots 200, `Crawl-delay: 1`, 15
  disallow; terms 200 with no automation/reuse prohibition found; 10 distinct current award articles observed,
  some with amounts/deadlines; DHET relays third-party announcements so external links are leads only),
  **G-02** `oead.at` (robots 200, `*` allows `/` except `/typo3/` and `/typo3conf/`, 28 named-bot groups, no
  delay; imprint requires `© OeAD` acknowledgement and excludes multimedia/framing/database access; 65
  `id="cNNNN"` panels/36 hash targets on the A–Z page), **G-03** `www.educanada.ca` (robots 200 with 9
  disallow; 6 programme pages, 3 with money/level signals e.g. ELAP `$8,600` for 4 months, SEP `$10,200`;
  **conditional** — terms page wording not captured because later re-fetches timed out, must be reviewed
  before enablement) and **G-04** `cscuk.fcdo.gov.uk` (robots 200 empty `Disallow:`; 7 programme links with
  observed values `£1,712`/`£2,000`/`£622` per month; copyright notice all rights reserved — **conditional**
  on explicit human acceptance under factual-fields-only use). `www.studyintaiwan.org` is **excluded**
  (copyrights page prohibits transmission/reproduction/modification/distribution without written
  authorisation). Deferred/low-yield portals, blocked hosts (403/412/429/timeouts) and the 25 university hosts
  showing a money+level sample signal are recorded; no host enabled, `GENERIC_HOST_CONFIGS` still holds only
  the 15 US configs, `sources.seed.yaml` still lists 18 approved sources and the live catalogue remains
  **186** (gap **1,814**). Honest yield: Wave 1 hosts yield tens, so 2,000 needs an approved
  university/broader official-provider wave. Docs-only: no schema, source, code or dependency change.

- [x] CR-17 step 8 (US Wave 1 live batches, extraction guards and queue resolution) — 15 signed-off US hosts
  crawled and pending review cleared (2026-12-23) — after D070's manual redirect check, the 15 US hosts ran
  in three batches plus a targeted HESC/MHEC reload following the final guards: batches 1/2/3 recorded
  93/78/82 crawled, 92/77/80 parsed, 1/0/2 failed (CFWV entry 404; ORISE entry 403, UTK `/ut-tri-star/` 404),
  43/39/31 candidates and 41/36/29 accepted; reload 45 crawled/45 parsed/0 failed, 30 candidates, 29 accepted,
  1 review item, 8 cycles. Three queued candidates were published through `review resolve --actor cr-17`:
  full-time NYS `tuition-assistance-program-tap`, `...hydrogen...` INTERN and
  `out-of-state-volunteer-scholarship`; the base NSF INTERN DCL duplicate was merged into the existing INTERN
  Program row (no catalogue change). Final live catalogue **186** (22 seed + 35 Edinburgh + 21 DAAD + 108 US:
  ACHE 2, Berkeley 21, CFWV 3, HESC 16, Next Steps Idaho 1, Iowa 7, LOSFA 5, MHEC 14, NSF 9, UGA 2, Utah 12,
  UTK 8, WSAC 8; DOE/ORISE/Erasmus 0) with **0** pending review rows. Extraction fixes (D071): amount caps and
  context guards, `health maintenance organization` homonym refusal, local ±120-char `no later than`
  eligibility window, `tuition expenses` value text, income/promo/example guards and host title/path fixes.
  Gate: typecheck, lint, **131 files/974 tests** PASS; pipeline build PASS; no schema/dependency change.

- [x] CR-17 step 8 (manual redirect robots check) — redirects followed manually so a disallowed target is never
  requested (2026-12-22) — `fetch/document.ts` adds `redirect?: "follow" | "manual"` and exposes `location`;
  `crawlSource` follows 301/302/303/307/308 `Location` hops (max 5, HTTP(S) only) and checks robots for each
  target before requesting it (cached same-host rules, `robotsFor` cross-host), returning the blocked outcome
  with null body/hash/validators and validators sent only on the first request. Supersedes the post-fetch
  discard in `bf40ffe`; `crawl.test.ts` asserts the disallowed redirect target is never requested and
  `document.test.ts` covers manual mode. Gate: typecheck, lint, **131 files/955 tests** PASS.

- [x] CR-17 step 8 (live batch compliance fix) — same-host redirect robots re-check + nullable effort facet test
  (2026-12-22) — first live batch `us-nsf-funding` (17 crawled, 17 parsed, 0 failed, 11 candidates, 8 accepted,
  1 duplicate, 2 review items, 0 rejected, 9 rollover changes) found that `/funding/opportunities/cise` (allowed)
  redirected same-host to `/funding/opportunities?sort=…`, which NSF's robots.txt disallows via
  `Disallow: /funding/opportunities?*`; `crawlSource` only re-checked robots on cross-host redirects. `crawl.ts`
  now re-checks the final URL's path+query after every fetch (cached robots same-host, fetched robots cross-host)
  and discards body/hash/validators when blocked; same-host error `robots.txt disallows this path after redirect`.
  Regression test added in `crawl.test.ts`; `query.test.ts` updated for nullable effort (silent rows stay out of
  the effort facet while status covers every match). Gate: typecheck, lint, **131 files/954 tests** PASS. D070
  recorded. Remaining live batches and queue resolution pending.

- [x] CR-17 step 8 (enablement) — 15 signed-off US Wave 1 hosts enabled (2026-12-22) — the human approved all 15
  Wave 1 hosts (`US-01`…`US-15`) under the findings/conditions in `docs/cr-17-us-sources.md`. `BursaryBot/0.1`
  re-checked each approved host's robots.txt/terms at enable time; findings recorded in
  `packages/pipeline/sources.seed.yaml` (now **18** approved sources: 3 original + 15 US). Per-host configs live
  in `packages/pipeline/src/extract/generic/hosts/` and are routed through `GENERIC_HOST_CONFIGS`. Path rules
  bound discovery/extraction (detail/exclude/index paths and patterns; index pages are discovery-only);
  offset-preserving `mask.ts` and per-host `sentenceExcludePatterns` guard evidence quotes; the generic reader
  uses strict effort classification (silent form alone → `null`, explicit no-essay retained) and guarded
  amount/eligibility/level extraction. UGA (`osfa.uga.edu`) and UTK (`onestop.utk.edu`) adopt `rate_limit_ms:
  10000` for their orphan `Crawl-delay: 10`; Iowa's `base_url` is the verified
  `https://educate.iowa.gov/higher-ed/financial-aid/scholarships-grants` hub (the researched path 404ed at
  enable time); LOSFA, Berkeley and UGA record `tos_url: null` where no general ToS was found. Excluded hosts
  (`vsac.org`, `iie.org`, `us.fulbrightonline.org`, `uconn.edu`, `fulbrightprogram.org`) remain disabled and
  omitted. `docs/cr-17-us-sources.md` records sign-off, enable-time re-check and excluded hosts. Tests: **131
  files/953 tests** (pipeline 49 files/350). `pnpm typecheck`, `pnpm lint`, `pnpm build` PASS (23 routes plus
  `ƒ Proxy (Middleware)`). No schema or dependency change. Live batches/queue resolution and catalogue count
  remain scheduled next.

- [x] CR-17 step 7 — US source research: robots.txt/ToS findings for sign-off (2026-12-20) —
  `docs/cr-17-us-sources.md` records the one-off 2026-12-20 research on candidate US official sources. Wave 1
  recommends 15 hosts pending human sign-off (US-01…US-15): NSF, DOE, ORISE, HESC New York, Iowa, WSAC
  Washington, ACHE Alabama, LOSFA Louisiana, MHEC Maryland, Next Steps Idaho, CFWV West Virginia, UC Berkeley
  scholarships, UGA, UT Knoxville and Utah. Tables also record accessible-but-deferred federal, state and
  university hosts, five excluded for anti-bot or permission terms (VSAC, IIE, Fulbright online, UConn,
  fulbrightprogram.org), and blocked/unavailable findings. No host is enabled: `GENERIC_HOST_CONFIGS` stays empty
  and `sources.seed.yaml` is unchanged; no schema, code or dependency changed. `pnpm prepush:check` PASS.
  Awaiting human approval of specific hosts before step 8.

- [x] CR-17 step 6 — crawl scale caps, source sharding and dispatch inputs (2026-12-20) — discovery caps raised
  from 5 levels/150 pages to **8 levels/2,000 pages per source per run**. `job/selection.ts` adds pure
  deterministic selection over enabled approved sources (`approvedSources` sorted by slug,
  `selectCrawlSources` with an optional `--source` allow-list and 1-based `--shard i/n` keeping every n-th
  source, `unavailableSourceSlugs` for a clear refusal). `runPipelineJob` accepts `sourceSlugs`, `shard`,
  `maxPages` and `maxDepth`; the summary counts selected sources and the result carries the shard. The `job`
  command adds `--source` (repeatable), `--shard <index>/<count>`, `--max-pages` (1–10000), `--max-depth`
  (0–20) with strict grammar, validates requested slugs against the approved registry, and prints whether a
  shard ran. `.github/workflows/cron.yml` exposes `shard`, `sources`, `max_pages` and `max_depth` as manual
  dispatch inputs passed through environment variables (no shell interpolation), and raises the pipeline
  timeout to 90 minutes; every selected source still uses its own rate limiter (schema minimum 1 s) and robots
  cache. `docs/deployment.md` documents the new options. Tests: **130 files/934 tests** (pipeline 48 files/332
  tests; 6 selection cases, 5 job-argument cases, cron workflow assertions and a Neon-guarded page-cap run
  proving only the entry page is crawled and no award is written). No schema or dependency change.

- [x] CR-17 step 5 — review option B: automatic identity merges, queued snapshots and approval publishing
  (2026-12-20) — dedupe now requires the same normalised provider before a fingerprint or title match, so two
  providers with the same title stay separate; a shared canonical URL still merges across providers. Every
  automatic duplicate writes a `catalogue_merges` row (published scholarship, source, candidate URL/title,
  matched URL, reason `canonical_url|fingerprint|trigram`, similarity, `merged_at`, unique per scholarship +
  candidate URL, idempotent on re-crawl). A review candidate now carries a `queuedCandidateSchema` snapshot in
  `review_queue.payload.candidate` (verified record, confidence, content hash, checked/fetched dates, source
  slug). `resolveReviewItem` runs in one transaction with `FOR UPDATE`: approving a row with a candidate
  re-checks the canonical URL (already published → `ReviewPublishError`, row stays pending), allocates a slug
  against every scholarship including soft-deleted rows, rolls the record over at the approval day, writes it
  through `writeAcceptedScholarship`, links the queue row to the new scholarship and records the decision;
  manual rows without a candidate remain resolve-only, and reject/merge never write the catalogue. CLI output
  and usage now say whether the catalogue changed. Shared `slug.ts` (`slugify`/`uniqueSlug`) was extracted from
  the offline chain. Migration `0007_omniscient_spectrum.sql` applied to Neon (8 migrations, 78 live awards,
  0 pending review rows). Tests: **129 files/927 tests** (pipeline 47 files/325 tests).

- [x] CR-17 step 4 — `parse5` generic evidence-backed HTML reader and registry routing (2026-12-20) — pinned
  `parse5@8.1.1` (MIT, pure JS) in `packages/pipeline`; `extract/generic/` adds a per-host-config reader that
  reads a detail page from configured selectors, prefers the content region as evidence scope when the supplied
  page text contains it (falling back to page text), keeps silent effort `null`, accepts any stated value
  (numeric amount or `value_text`), requires a stated level and value, and attaches verbatim snippets to every
  non-null claim (levels, amount/currency, value text, deadline, citizenship/residency/exclusions, study
  countries by rule, merit/need, award type/recurrence). `GENERIC_HOST_CONFIGS` is deliberately empty so no
  host is enabled before robots/ToS sign-off. Shared changes: `normalizeDate` takes `{ dayFirst: false }`;
  `splitSentences` treats month, degree and `U.S.`/`U.K.` abbreviations as sentence internals;
  `snippetStatesCurrency` recognises attached currency tokens; `snippetStatesNumber` matches scaled wording
  (`1.5 million`, `50 thousand`); `snippetStatesText` checks stated benefit phrases. `extractorForUrl`/
  `RoutedExtractor` route DAAD → Edinburgh → configured generic host → Edinburgh fallback, with aliases checked
  against configured hosts. Nine remote-Neon suites now carry the existing 30 s harness timeout so default
  `pnpm test` does not time out on cold Neon connections. Tests: **129 files/918 tests** (pipeline 47
  files/316 tests). No schema change.

- [x] CR-17 step 3 — verifier/extractor policy (2026-12-19) — `snippetStatesText` checks that a stated
  `value_text` appears in its snippet (case/whitespace-normalised); the verifier now drops a mismatched
  `value_text`, keeps silent effort as `null`, still rejects without a proven level, and rejects a candidate
  whose numeric amounts and `value_text` are all null (`a stated value (numeric amount or value_text) is
  required`). Shared `statedValuePhrase`/`valueTextClaim` recognise narrow benefit phrases (tuition/fees,
  stipend, living/travel/research costs, maintenance, insurance, accommodation, books/materials, full
  scholarship/funding/ride). Edinburgh accepts silent effort, reads numeric amount or else stated benefit
  text (skipping historical/add-on sentences) and skips only when level or both amount/value are absent;
  DAAD reads `Value`/`What can be funded?`/`What is supported?` sections for benefit text, accepts silent
  effort and skips only when level or value is absent. Both add `value_text` evidence and count the stated
  value in confidence signals. E2E partial fixture now proves `value_text` while its amount is nulled.
  Tests: 119 files/858 tests.

- [x] CR-17 step 1 — recorded the approved CR and task list.

- [x] CR-17 step 2 — nullable effort and stated value-text contracts, migration and honest display (2026-12-19) —
  `scholarships.effort` is now nullable (`null` = silent, never guessed), `scholarships.value_text` holds a
  stated non-numeric value trimmed to 1–300 characters with a DB length check, and evidence keys include
  `value_text`. Migration `0006_curved_odin.sql` applied to Neon (7 migrations, 78 live awards still present).
  Pipeline write/seed loaders carry `value_text`; the web detail, search and match rows expose it and render it
  when no numeric amount exists; silent effort reads "Unknown" with zero pips; report counts unknown effort
  separately instead of indexing null. Tests: 119 files/846 tests.

- [x] CR-14 live deployment setup, verification and release (2026-12-18/19) — the human created the Render web
  service and Pages, the app answered at <https://bursary-s0yy.onrender.com> with the live database (77 awards
  at setup, 78 after the first scheduled run; 6 migrations), canonical/sitemap/robots on the Render origin,
  nonce CSP and security headers, working 404s and OG card, and a self-cleaning `playwright-live-*@example.org`
  sign-up/sign-in/sign-out journey across `/onboarding`, `/matches` and `/tracker`. `README.md` now names both
  live URLs; the release gate, merge to `main`, Pages publish, Render redeploy of the branch code, the first
  scheduled job and tag `v1.1.0` close the release (details in the Verification Log).

- [x] CR-16 item 3 — mail configuration and docs (2026-12-18) — configuration and documentation only, no code
  change (D062). `apps/web/src/mail/mailer.ts` already selects Resend over `fetch` when both `RESEND_API_KEY`
  and `MAIL_FROM` are non-blank and otherwise keeps the console transport that logs only a redacted line and
  never claims an email; the tracker and `/filters` already label the console transport, and
  `scripts/deployment-rules.mjs` rejects a half-set pair. `.env.example` replaces the stale "Phase 2+
  integrations. Leave blank for now." comment with the real contract (both values, verified sender, console
  fallback, host runtime + GitHub secrets). `docs/deployment.md` gains a **Mail (optional)** section covering
  Resend setup (account, verified domain/sender, API key), the both-or-neither rule, console log format and
  retry behaviour (Resend non-2xx throws `Resend answered <status>`, digest pending row deleted for retry,
  reminder stays `scheduled`), and clarifies the known deployment limit that transport is runtime-selected and
  used only for reminders and weekly digests (verification/reset still off). Gate: typecheck, lint, **118
  files/830 tests**; real Resend delivery awaits the human's Resend account and keys in Render/GitHub secrets.

- [x] CR-16 step 5 — patched esbuild override (2026-12-18) — `pnpm-workspace.yaml` adds
  `overrides: { "@esbuild-kit/core-utils>esbuild": "0.25.12" }` (pnpm 11 ignores the legacy `pnpm` field in
  `package.json`, so the setting lives in the workspace file). The transitive `esbuild@0.18.20` under
  `better-auth > drizzle-kit > @esbuild-kit/esm-loader` is gone; `pnpm why esbuild` shows only `0.25.12` and
  `0.28.2`. Lockfile drops all `@esbuild/*@0.18.20` snapshots; `pnpm install --frozen-lockfile` passes;
  `pnpm audit --prod` reports **no known vulnerabilities** (GHSA-67mh-4wv8-2f99 no longer present).
  `drizzle-kit@0.31.11` was not bumped; `pnpm db:generate` runs and reports "No schema changes, nothing to
  migrate", proving drizzle-kit works with the override. Gate: typecheck, lint, contrast (4), **118 files/830
  tests**, build (23 routes + proxy), **78/78 Playwright**, Lighthouse `/` 0.97 and detail 1.0 (empty
  assertion log). No source or schema change.

- [x] CR-16 step 4 — profile institutions and study languages in the matcher (2026-12-18) — `completed` (D060).
      `packages/schema/src/enums.ts` adds `STUDY_LANGUAGES` (12 ISO 639-1 codes: `ar`, `de`, `en`, `es`, `fr`,
      `it`, `ja`, `ko`, `nl`, `pt`, `ru`, `zh`) and `StudyLanguage`. `packages/schema/src/profile.ts` adds
      `institutions` (newline/array of trimmed 1–160 char names, max 50) and `studyLanguages` (enum codes, max 50)
      to the input contract, stored nullable on `profileSchema`. `profiles` gets `institutions text[]` and
      `study_languages text[]` (migration `0005_fluffy_skreet.sql`, applied to Neon). The form gains a textarea
      (`InstitutionListField`, one per line) and a checkbox picker (`LanguagePicker`, labelled "Languages you
      study in", stating that test scores are separate) in "What you want to study"; shared `FieldFrame` and
      `LANGUAGE_LABELS`/`languageName` live in `profile/field-frame.tsx` and `search/labels.ts`. The matcher now
      has ten criteria with weights summing to 100 (`level 20`, `citizenship 20`, `residency 10`, `gpa 10`,
      `age 5` hard; `studyCountry 10`, `discipline 10`, `institution 5`, `language 5`, `need 5` soft):
      `institutionCheck` compares names case-insensitively and `languageCheck` accepts a code or plain name
      (`en` ↔ `English`) against `eligibility.language`; `isMatchProfileBlank` counts either list as an answer.
      `match/query.ts` maps `institutions`/`language` from the eligibility row. Pipeline capture needed no code
      change: the DAAD reader already records disciplines, institutions and language only from sentences that
      state them, each with a verbatim evidence snippet (DAAD tests prove all three); Edinburgh pages state
      neither broad discipline nor language of instruction, so those stay unknown deliberately, and `tags`
      remains unknown until an applicant-side tag concept exists. Tests: **118 files/830 tests** (16 new cases
      across schema profile, form/options/profile-form, labels, actions, profile query and matcher evaluate/rank/
      summary/query). Gate: typecheck, lint, contrast (4), build (23 routes + proxy), **78/78 Playwright**,
      Lighthouse `/` 0.97 and detail 1.0 (empty assertion log). Neon after migration: 6 migrations, new array
      columns present, 0 test users/profiles/applications/`rate_limits` rows, 77 live awards.

- [x] CR-16 step 2 — shared Postgres rate limits (2026-12-18) — `packages/db/src/schema/rate-limits.ts` adds
      `rate_limits(scope, bucket, count, reset_at)` (composite PK `(scope, bucket)`, index on `reset_at`) and
      migration `0004_outstanding_power_pack.sql` creates it. `apps/web/src/http/rate-limit.ts` is now an async
      `FixedWindowLimiter` that spends each hit with one `INSERT ... ON CONFLICT DO UPDATE ... RETURNING` using
      ISO timestamps cast `::timestamptz` (postgres-js rejects `Date` parameters in raw `execute`), with a pure
      `limitDecision` helper. `limiters.ts` keeps the API 120/min, server-action 60/min and auth 30/min budgets
      shared through `checkSharedLimit`/`actionBudget`; the API guard, auth route, profile, saved-filter and
      reminder actions await them and fail closed if the store is unavailable (API/auth 500 `LIMIT_UNAVAILABLE`,
      actions return their try-again message without writing). Tests: 2 pure decision cases + 4 Neon cases
      (budget and reset, independent buckets/scopes, two database connections sharing one budget, 12 concurrent
      requests yielding exactly 5 allowed), profile action over-budget/unavailable cases, and authorization
      suites clearing `rate_limits` rows; `cleanup-e2e.mjs` clears the table with its test users. Gate: typecheck,
      lint, contrast (4), **118 files/814 tests**, build (23 routes + proxy), **78/78 Playwright**, Lighthouse
      `/` 0.97 and detail 1.0 (empty assertion log), `pnpm prepush:check`. No dependency change.

- [x] CR-16 step 1 — user foreign keys and cascade (2026-12-18) — `packages/db/src/schema/profiles.ts` now
      references `"user"(id)` with `ON DELETE CASCADE` from `profiles`, `applications`, `saved_filters`,
      `reminders`, `notifications` and `saved_scholarships`; migration `0003_dapper_switch.sql` adds the six
      constraints. Deleted the dev orphans before applying (1 orphan profile, 3 orphan `test-reminders-*`
      applications, 1 orphan reminder cascaded with its application); the DB now holds 0 orphans, 0 users and
      77 live awards. Neon-guarded tests create users before writing user-owned rows and clean up by deleting
      the user; new `packages/db/src/user-cascade.test.ts` proves an orphan profile insert is refused (`23503`)
      and deleting a user removes profile, saved scholarship, application (tasks, notes, reminders), saved
      filter, digest and notification rows. `packages/db/scripts/cleanup-e2e.mjs` now only deletes users and
      relies on the cascade. The existing match query test counts only awards joined to eligibility, so a
      parallel pipeline test's transient rollover row cannot make it flaky. Tests: 117 files/810 tests; typecheck
      and lint PASS. Schema change only; no dependency change.

- [x] CR-15 catalogue gap, Edinburgh reload, DAAD extractor and review queue (2026-12-17) — the live catalogue is
      77 awards (22 seed + 34 Edinburgh + 21 DAAD) and `review list --status pending` is empty. Step 1 fixed dedupe
      scoring (D056, `b875711`). Step 2 resolved the 11 Edinburgh pending rows (9 distinct awards approved, the two
      Bseisu rows merged into the first); step 3 deleted the stale Edinburgh rows/events/queue items/crawl state,
      then the reload published 34 Edinburgh awards (152 crawled, 151 parsed, 1 failed AHRC 404, 39 candidates,
      34 accepted, 5 duplicates, 0 reviews). Step 4 added the shared sentence/snippet helpers
      (`extract/text.ts`), extended essay effort wording and EUR `euro`/`euros` claim tokens, and built the
      deterministic DAAD reader (`extract/daad/{page,discover,fields,catalog,index}.ts`) plus host router
      (`extract/registry.ts` -> `RoutedExtractor` in `commands/job.ts`, D057): entry -> `scholarships.js` (59
      detail URLs) -> detail pages with verbatim evidence for every non-null field, null deadlines, pages without
      stated effort/level skipped. Live DAAD run: 212 crawled (152 Edinburgh + 60 DAAD), 211 parsed, 1 failed; 69
      candidates, 21 DAAD accepted, 0 rejected, 6 DAAD pending review items (5 distinct awards approved, 1 EPOS
      candidate merged into the seed DAAD EPOS row by `review resolve --actor cr-15`). Step 5 confirmed
      `review list --status pending` empty and counted the catalogue from Neon. Tests: 27 new (8 text, 2 claims,
      14 DAAD, 3 registry); gate typecheck, lint, contrast (4), **116 files/808 tests**, build (23 routes plus
      proxy), **78/78 Playwright**, Lighthouse `/` 0.97 and detail 1.0, `pnpm prepush:check` PASS. No schema or
      dependency change.

- [x] P4-T10 final status and release — Phase 4 closed and tagged `v1.0.0`. The branch tip `f35df46` (docs-only
      since P4-T09) was re-verified end to end, merged to `main` with `--no-ff`, tagged and pushed. Gate:
      typecheck, lint, contrast (4), **111 files/777 tests**, build (**23 routes plus `ƒ Proxy (Middleware)`**),
      **78/78 Playwright** (39 Chromium + 39 WebKit) with axe on both engines, Lighthouse `/` 0.97 and the
      detail page 1.0, `pnpm check:fresh-clone` and `pnpm prepush:check`. Teardown left zero test accounts,
      profiles and applications. No code, dependency or schema change in this task; the release carries the 47
      live awards (22 seed + 25 Edinburgh), the daily job, the deployment check and the cross-browser gate.

- [x] P4-T09 cross-browser gate and fresh-clone proof — the browser suite now runs on Chromium and WebKit, and a
      clone with no database or secrets proves itself. `playwright.config.ts` adds `webkit` (`Desktop Safari`)
      beside `chromium`, so all 39 cases run twice, and `.github/workflows/ci.yml` installs both engines
      (`playwright install --with-deps chromium webkit`). Adding WebKit exposed a real defect: the CSP tied
      `upgrade-insecure-requests` to `NODE_ENV=production`, and `next start` is production on a plain HTTP
      server, so WebKit rewrote every stylesheet, font and script request to `https://localhost:3000`, failed
      them and rendered an unstyled page. `contentSecurityPolicy(nonce, secureRequest)` now adds the directive
      only when the request arrived over HTTPS, decided by `isSecureRequest` over the URL protocol and
      `X-Forwarded-Proto` (D055); `e2e/security.spec.ts` asserts it is absent on plain HTTP and present for
      `x-forwarded-proto: https`. Two specs became engine-aware: the skip-link test proves document order on
      WebKit (Safari keeps Tab-to-links off) and focus on Chromium, and the sign-in outage test retries the whole
      interaction because WebKit hydrates the controlled form later and wipes a pre-hydration fill. The
      onboarding address carries a random suffix as well as the clock, so the two projects cannot sign up the
      same account in one tick. `scripts/fresh-clone.mjs` (`pnpm check:fresh-clone`) clones the branch into a
      temp directory, strips `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `BETTER_AUTH_SECRET`, `HSTS_PRELOAD` and
      the mail pair, then runs install → typecheck → lint → test → build, keeping the clone on failure and
      removing it on success; the database suites skip honestly. No dependency or schema change.

- [x] P4-T08 deployment config and docs — a deployment now has one check, one opt-in and one guide.
      `scripts/deployment-rules.mjs` holds the rules in plain JavaScript with JSDoc types, because
      `apps/web/next.config.ts` and a Node script must import the same file (D003, D054): `deploymentOrigin`
      normalises `NEXT_PUBLIC_SITE_URL`, `hstsPreloadEnabled` is true only for `HSTS_PRELOAD=true` plus an
      `https` origin, `hstsValue` returns `max-age=63072000; includeSubDomains[; preload]`, and
      `deploymentProblems` names a missing or non-postgres `DATABASE_URL`, a missing or sub-32-character
      `BETTER_AUTH_SECRET`, a missing/malformed/path-bearing/non-HTTPS origin, a non-boolean `HSTS_PRELOAD`, a
      preload opt-in that cannot take effect, and a half-set `RESEND_API_KEY`/`MAIL_FROM` pair — never a value.
      `scripts/deploy-check.mjs` (`pnpm deploy:check`) prints `PASS` or `FAIL <problem>` and exits 1; it reads the
      process environment only, so the guide says a local `.env` is not consulted. `next.config.ts` now sends
      `hstsValue(process.env)` instead of a hard-coded `preload`, and `.env.example` documents the opt-in's
      "permanently HTTPS" gate and the rebuild it needs. `docs/deployment.md` covers requirements, the variable
      table (with build-time vs runtime), the build/run sequence, database seeding, the cron secrets and
      variables, headers/caching/rendering, health checks and the known single-instance limits; it names no
      hosting vendor. `README.md` states the current phase, links the guide, lists the real commands and adds
      `docs/deployment.md` to the layout. No dependency or schema change.

- [x] P4-T07 production dataset — the daily job now extracts real awards from the approved Edinburgh funding
      subsite instead of recording documents with zero candidates. `packages/pipeline/src/extract/edinburgh/`
      is a deterministic same-host reader: `page.ts` recognises a detail page by one `<main>`, an `<h1>`, a
      lead paragraph and an `Eligibility` heading (a category or school listing has no eligibility section),
      clips title and lead to the 300-character contract, splits sentences without breaking `11.00am`, and
      bounds every evidence snippet to 30 words/380 characters; `fields.ts` reads amounts, deadline and status,
      levels, countries, study country, merit/need, award type and recurrence; `discover.ts` follows only links
      inside `<main>` on the approved host, normalises `www.ed.ac.uk` to `registryservices.ed.ac.uk` (the
      301 target), accepts only `/student-funding/` and `/scholarships-and-student-funding/` paths, and drops
      files, fragments, mail and off-site links; `index.ts` is the `Extractor` with its own 0.55/0.65/0.75
      confidence, which still enters the 60/40 verifier. Honesty rules: an amount sentence that is
      "to be confirmed", a past-year "this was", a top-up or "will also be awarded" supplement leaves the
      amount null; a deadline needs a deadline/closing sentence and two distinct dates leave it null while the
      stated dates decide status (a single future date outranks "has now passed" for another school); a level is
      claimed only from the sentence that names the most levels and only for levels that the bounded snippet
      itself contains, after skipping related links, widening-access text, prior-degree exclusions,
      undergraduate qualification clauses, pathway wording and document lists; "postgraduate" counts only
      before a course noun, and "research degree" no longer counts as doctoral; a page that states no effort
      level (D013) or no level is skipped. `crawlSource` takes a shared `wait` and an optional `robotsFor(url)`,
      re-checks robots on the redirect host, discards a disallowed body and exposes `finalUrl` (printed as
      `Final:`); `runPipelineJob` crawls breadth-first with one limiter and one robots cache per origin, writes
      one `source_documents` row per URL, and caps discovery at five levels/150 pages per source per run.
      `sources.seed.yaml` records `registryservices.ed.ac.uk` with 2026-12-15 findings (same Drupal robots.txt,
      same terms, the 301 explained), and `commands/job.ts` constructs `EdinburghExtractor`. Live run
      (2026-12-14): 152 pages crawled, 151 parsed, 1 HTTP 404 dead link, 39 candidates, 25 accepted,
      3 duplicates, 11 near-duplicate review items, 0 rejected, 9 cycles; the catalogue is now 47 live awards
      and rollover has closed the seed's passed deadline. The first two runs' Edinburgh rows, events, review
      items and crawl state were deleted before republishing, because a corrected extractor cannot re-insert a
      URL that already exists. Tests: 27 new (24 Edinburgh unit cases including snippet-proven levels, the
      supplement refusal, both-levels and listing/no-effort skips, discovery filtering; 2 redirect-robots crawl
      cases; 1 Neon-guarded discovery run that crawls a discovered page and persists its record). The
      live-count web tests (`seo`, `match`, `search`) now read the loader and the expected set in one
      repeatable-read transaction, and the level-facet assertion accepts a sum above the award total when an
      award states two levels. `e2e/discover.spec.ts` reads the stated catalogue size instead of hard-coding 22.
      No dependency or schema change.

- [x] P4-T06 scheduled crawl, verification, rollover and alerts — `.github/workflows/cron.yml` runs every day
      at `17 5 * * *` and by hand. Two jobs share `secrets.DATABASE_URL`: `pipeline` installs, builds the
      packages and runs `pnpm --filter @bursary/pipeline start job --json`; `alerts` also reads
      `vars.NEXT_PUBLIC_SITE_URL` and the optional `secrets.RESEND_API_KEY` / `MAIL_FROM`, then runs
      `pnpm job:alerts`. `packages/pipeline/src/job/*` upserts the approved registry into `sources`, keeps crawl
      validators in `source_documents` (`(source_id, url_hash)` from `sha256Hex(url)`), classifies each crawl as
      `parsed`/`unchanged`/`skipped`/`failed`, hands a fetched body to `runEndToEnd`, persists every accepted
      scholarship whole (eligibility, evidence with the page's `content_hash`, idempotent cycles), writes one
      verification event per candidate plus `unreachable` events for failed and skipped fetches, queues a review
      item only once per pending candidate URL, and then rolls over every non-deleted award without rewriting a
      stated deadline. A failed fetch preserves the last known validators, hash and fetch date. `crawlSource`
      accepts `previousState` (and an optional `statePath`) and returns the body; `runEndToEnd` returns the
      accepted record and its event; `pnpm job:pipeline` is the same command. The alerts side is
      `apps/web/src/jobs/*`: `digestDue` holds a weekly digest until the last sent period ended seven days ago
      (an unreadable date never resends), `deliverDigests` reads enabled filters joined to their account,
      chains the period from `DISTINCT ON (saved_filter_id)` sent rows, carries the failing filter's period for
      a retry and logs only the error name, and `runAlertsJob` first delivers unscoped due reminders. The cron
      entry is bundled by `apps/web/scripts/alerts-job.mjs` into git-ignored `apps/web/.jobs/alerts.mjs` with
      esbuild and workspace packages external. `MockExtractor([])` remains the only extractor (CR-5), so a real
      run records documents and zero candidates honestly. Tests: 14 new (3 job-argument, 2 source-row and crawl
      classification, 1 Neon-guarded full run with a cloned candidate, second-run dedupe, pending review-item
      idempotency and a synthetic passed deadline rolled over once, 5 digest cadence, 1 Neon-guarded
      send/skip/retry with a scoped filter, 2 cron-workflow cases). No dependency or schema change; the esbuild
      bundle script reuses the root devDependency.

- [x] P4-T05 security — headers, CSP, origin checks, bounded bodies, rate limits and a dependency audit.
      `apps/web/proxy.ts` issues a fresh nonce per document request on `x-nonce` and returns the matching
      `content-security-policy`: scripts are `'self' 'nonce-…' 'strict-dynamic'`, styles keep
      `'unsafe-inline'` deliberately (Next and React write style attributes), images allow `data:`/`blob:`,
      `object-src` and `base-uri` are `'none'`, `frame-ancestors` is `'none'`, and
      `upgrade-insecure-requests` is added only when `NODE_ENV=production`. The matcher skips
      `_next/static`, `_next/image`, `favicon.ico`, `robots.txt`, `sitemap.xml`, `icon.svg` and the OG card.
      `app/layout.tsx` reads `headers()` and stamps the same nonce on the inline theme script; that read makes
      every HTML route dynamic (`ƒ`), including `/_not-found`, which is the price of a nonce rather than a
      hash. `next.config.ts` adds `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`,
      `Permissions-Policy`, `Cross-Origin-Opener-Policy` and HSTS to every route. `authoriseMutation` guards
      every mutating applications and tracker child route: 401 without a session, 403 for a missing or foreign
      `Origin`, 429 with `Retry-After` over budget; `readJson` refuses a body over 16 KiB with 413 before
      parsing. Auth POSTs are limited to 30/min per client address, mutating APIs to 120/min per account and
      server actions (profile, filters, digest, reminders) to 60/min per account. Zod's JIT is disabled in
      `packages/schema/src/zod.ts` (every schema module imports `z` from there) because its `Function("")`
      probe is a CSP eval violation Chrome reports even though Zod falls back safely. `pnpm audit` reports one
      moderate dev-server advisory in `esbuild <=0.24.2` through `better-auth > drizzle-kit > @esbuild-kit`;
      no dependency changed, because an override would need a CR and the advisory is not on a production
      request path. Tests: 12 new security unit cases, 2 authorization boundary cases (foreign/missing origin,
      oversized body), 1 schema configuration case, and a 3-case Playwright security spec; the command
      palette's hydration race is now one shared `e2e/palette.ts` retry helper used by three specs.

- [x] P4-T04 error, empty and loading states — the product now answers its own 404 and failures instead of
      Next's defaults. `app/not-found.tsx` states the 404, keeps itself out of the index and offers the
      catalogue and matches as ways forward; `app/error.tsx` is a client boundary inside the root layout with a
      focused heading, a retry, a home link and a digest reference, logging only `error.name` and
      `error.digest` (a driver message can carry the connection string); `app/global-error.tsx` supplies its
      own document and repeats the audited light tokens because the theme script never ran. Every data-bearing
      route has a static skeleton (`src/ui/loading.tsx` + six `loading.tsx` files): it names itself once in an
      `sr-only` `role="status"`, carries a screen-reader heading and a `main` landmark with no `id="main"`
      (the streamed fallback and the real page can briefly coexist, and duplicate ids would break the skip
      link), hides the decoration from assistive technology, and animates nothing, so the reduced-motion audit
      stays green. The catalogue moved into the `(discover)` route group so its loading boundary cannot cover
      `/s/[slug]`; without that move a streamed fallback committed `200` before `notFound()` could answer
      `404`. `/matches`, `/tracker`, `/filters` and `/onboarding` share one `src/ui/notice.tsx` panel for
      outages and empty states, and the sign-in form turns a rejected request into "We could not reach the
      server…", marks the form `aria-busy` and lets the reader retry. Tests: 6 loading surfaces, 2 route-error,
      2 global-error, 2 not-found and 1 sign-in source case (13 new), plus a 4-case Playwright states spec.
      No dependency or schema change.

- [x] P4-T03 SEO — sitemap, robots, canonicals and OG. `src/seo/sitemap.ts` builds the entries from the live
      rows (`deleted_at IS NULL`), sorts by slug, keeps the index at priority 1 and an award at 0.8, and omits
      `lastModified` rather than inventing a date when `last_verified_at` is absent or unparseable; the index
      takes the newest verification date. `src/seo/query.ts` reads the slugs, `app/sitemap.ts` is
      `force-dynamic` so a pipeline write appears without a rebuild, and `next.config.ts` caches the response
      for an hour at a CDN. `src/seo/robots.ts` allows the catalogue and names the six account-only paths plus
      the sitemap; `app/robots.ts` is static. The catalogue's canonical is `/` with website OG/Twitter tags, so
      filtered permutations share one address. The OG card now answers 404 for a missing or deleted slug
      (matching the page and the sitemap), keeps the branded fallback only for a database failure, and sets
      `OG_CACHE_CONTROL` on the successful `ImageResponse` so a 404 is not cached as an image. Tests: 5 sitemap,
      3 robots, 1 Neon-backed row test, 2 OG cases and a 4-case Playwright SEO spec; the metadata spec's
      unknown-slug case now expects a 404 card. No dependency or schema change.

- [x] P4-T02 performance to budgets — the read paths now issue independent statements together instead of
      waiting three times. `searchScholarships` runs the total, the six self-excluded facet counts and the page
      in one `Promise.all` (eight statements, pool max 10); `loadScholarshipDetail` left-joins eligibility into
      the record query and reads evidence through the slug in parallel; `app/s/[slug]/page.tsx` and the
      intercepted drawer start `loadDetailApplicationState` before awaiting the detail, with the page handling
      either error without an unhandled rejection; `/matches` uses `Promise.allSettled` for profile and
      candidates while preserving the profile, catalogue and blank-profile states; `/filters` fetches the list
      and the account's digest lines together, and `latestDigests` selects `DISTINCT ON (saved_filter_id)` with
      `sent_at IS NOT NULL`, so an unsent row cannot hide the last sent one and the read is bounded by filters
      rather than by every weekly digest. Latency assertions were added for detail (5 runs < 1500 ms), match
      candidates (3 < 1500 ms), detail application state (5 < 1000 ms), the tracker board (3 < 1500 ms) and
      the whole-account digest read (new Neon case). `lighthouserc.cjs` moves performance, LCP and TBT from
      warnings to errors alongside CLS, accessibility, best practices and SEO. No dependency or schema change.

- [x] P4-T01 motion polish and reduced-motion audit — motion stays opt-in inside
      `@media (prefers-reduced-motion: no-preference)`, and each native dialog now names its surface:
      `palette-in` (scale) for the command palette, `sheet-in` (rise) for the phone filter sheet and the
      mobile drawer, `drawer-in` (slide from the right at `min-width: 40rem`) for the desktop drawer, and
      `dialog-in` for the save-filter modal; the bare `dialog[open]` rule remains a fallback. The reduced-motion
      reset is unchanged. `src/ui/motion-audit.test.ts` grew from 5 to 8 tests: it scans shipped TSX in `app/`
      and `src/`, requires every `<dialog>` to declare one of the four `data-motion` values, forbids
      `animate-*`, `transition-all`, `transition-transform` and hover/scale/translate utilities, allows only
      `transition-colors`, and proves defined keyframes exactly match those referenced in the safe block.
      `e2e/motion.spec.ts` adds three Chromium cases: default palette computes `palette-in`, default desktop
      drawer computes `drawer-in`, and `reducedMotion: "reduce"` opens both with `animationName: none` and
      animation/transition durations <= 0.01 ms (Chromium reports `1e-05s`). No dependency or schema change.

- [x] P3-T10 phase gate, merge and tag — the whole branch re-verified on its tip (`9c602e8`), then merged to
      `main` with `--no-ff` and tagged `v0.3.0`. Typecheck, lint, contrast (4), 98 files/674 tests, build and
      25/25 Playwright (47.9 s) passed; teardown left zero test rows. The first e2e run hit one palette-timing
      flake in the axe spec (the input was not visible within 5 s); the accessibility spec then passed 8/8
      alone and the full suite 25/25 on the next run, with no code change in between. The push-to-main CI run
      then showed the Browser job red: CI set no `BETTER_AUTH_SECRET` and built with `NEXT_PUBLIC_SITE_URL` on
      `127.0.0.1` while the suite signs in on `localhost`. Fixed in `fad41c7`, proved on PR #1 (CI
      `49113591335`), merged as `8dc1be8` and re-released as `v0.3.1`. That GitHub merge commit was authored
      with a personal email; the human approved rewriting it to the noreply identity, so the docs commits are
      `22e5077`/`78fcc35` and rewritten `main` CI `49114820280` is green.

- [x] P3-T09 authorization and ownership tests — the public boundary, not just the query layer. 
      `apps/web/src/applications/authorization.test.ts` drives all twelve tracker routes (list/save, stage
      patch and remove, task/note/reminder add, patch and delete, and the calendar) with a mocked session and
      pool against Neon: every route answers 401 without a session, a malformed or foreign id answers the same
      404 body as an id that never existed, bodies are re-validated (400), the list contains only the caller's
      rows, owner writes reach 201/204, and the owner's rows survive every stranger attempt. The calendar holds
      only the session account's events. `src/filters/authorization.test.ts` proves the four saved-filter server
      actions are owner-scoped the same way: signed out is refused, a foreign and a missing filter id return one
      "no longer exists" answer, no alert is toggled and no digest is recorded, while the owner can toggle,
      record a digest and delete. `alerts/reminders.test.ts` gains a scoped-delivery case: one account's run
      mails only its own due reminder, and the unscoped job path then reads the other. The suite runs the shipped
      handlers (mock only `getSession`, `serverDatabase` and `next/cache`) and cleans its own rows (D046).

- [x] P3-T08 admin review queue — the operator side is a pipeline CLI command, chosen by the human, so there is
      no second web auth surface or role column. `packages/pipeline/src/review/queue.ts` lists `review_queue`
      rows newest first (pending by default, optional reason and a 1–200 limit) with the award joined for
      readability, and resolves one `pending` row to `approved`, `rejected` or `merged` with `resolved_by`,
      `resolved_at` and optional notes. A second resolve, an unknown id and an already-resolved id all return
      null, so existence cannot be probed. `review/args.ts` owns the grammar, `review/format.ts` states that no
      catalogue row changed, and `commands/review.ts` opens the same database as the pipeline under
      `DATABASE_URL` and prints only an error name on failure. `drizzle-orm` became a direct pipeline
      dependency at the already-pinned version; no new package version and no schema change.

- [x] P3-T07 reminder delivery and ICS export — a stored reminder finally leaves the database, and a stated
      deadline becomes a calendar file. `src/alerts/reminders.ts` selects `reminders.status = 'scheduled'` with
      `send_at <= now`, joined to the owned application, award and account, optionally scoped by `user_id`;
      `deliverDueReminders` mails each row and marks it sent only after the transport accepted, leaving a
      refusal scheduled for a retry. `src/alerts/actions.ts` re-reads the session, uses `selectMailer()` and names
      the console transport rather than claiming an email. `ReminderTools` on `/tracker` shows the due count and
      calls it. `src/tracker/ics.ts` is a pure RFC 5545 builder (CRLF, escaping, 75-octet folding, an exclusive
      all-day `DTEND`, and scheduled reminders as `VALARM`), served by `/tracker/calendar.ics` behind a session
      with `no-store` and an attachment filename. No schema change.

- [x] P3-T06 saved filters and alert digests — the rail's filter is persisted per account, and a digest is one
      filter, one period and the awards added inside it. `packages/schema/src/saved-filter.ts` holds the input,
      row, alerts patch, digest item/payload/summary contracts. `src/filters/{form,query,actions}.ts` parse the
      page's own query string, scope every statement by `user_id`, and re-read the session in each server action.
      `src/alerts/digest.ts` is pure (period chaining, subject, text, truncation, unreadable-filter note);
      `src/alerts/query.ts` reuses the search plan and counts `created_at` inside the window; `src/alerts/send.ts`
      writes the row first, mails, then marks it sent. `src/mail/mailer.ts` is one interface with a console
      transport by default and Resend over `fetch` when configured. `/filters` turns alerts on, records a digest
      with Send now, and deletes the filter (digests cascade). No schema change: both tables arrived with P1-T02.

- [x] P3-T05 Kanban tracker — seven stage columns over the P3-T04 API, with two move paths and honest children.
      `packages/schema/src/tracker.ts` holds the task, note, reminder and tracker-entry contracts;
      `src/applications/tracker-query.ts` reads a board in four queries and is the only writer for the children;
      six routes under `/api/applications/[id]/*` re-validate and answer 401/400/404. `groupByStage` orders a
      column by nearest deadline (silent last) and the keyboard lift clamps at both ends with focus returning to
      the moved card. A reminder body names a lead time only, so the stored instant cannot be a time the
      interface never offered, and a silent or passed deadline is refused, not moved. The card's panels keep the
      previous list when a write fails. The header wraps rather than overflowing 390 px (D042).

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
Lighthouse performance ranged 0.91–0.98 across runs on one build (LCP 0.2 s, CLS 0); saved filters now exist
on `/filters` (P3-T06), reminder delivery and the ICS export on `/tracker` (P3-T07), and the phase ends at P3-T10.
Blocked: nothing.

## Phase 3 summary

Better Auth email+password on our own Postgres with a profile model and a 60-second, `noindex` onboarding; a
tri-state eight-criterion matcher that excludes only on a stated hard mismatch and explains every point; saving as
the first tracker stage over an owner-scoped applications API; a seven-column Kanban board with pointer and keyboard
moves, checklists, notes and derived reminders; saved filters with period-chaining digests over one mail interface
(console by default, Resend when configured); on-demand reminder delivery and an RFC 5545 calendar export; the
admin review queue as a pipeline CLI; and boundary tests that drive the shipped routes and server actions against
Neon. Gate: typecheck, lint, contrast (4), 98 files/674 tests, build, 25/25 Playwright with axe surfaces; commits
`f3dd917`…`9c602e8`; tag `v0.3.0` on the merge to `main`, re-released as `v0.3.1` after the CI browser job fix.

Risks: email verification and password reset are still off, so sign-up does not prove address ownership; the
applications API and child routes have no CSRF token until P4-T05; reminder delivery and digests are on demand until
the P4-T06 cron; `user_id` columns carry no foreign key; the catalogue is still 22 rows; `NEXT_PUBLIC_SITE_URL` is
unset until P4-T08. Blocked: nothing.

## Phase 4 summary

Motion polish with four named dialog surfaces and a reduced-motion proof; read paths that issue independent
statements together, with Lighthouse performance/LCP/TBT/CLS as errors; a sitemap, robots, the catalogue canonical
and a 404-aware cached OG card; the product's own 404, route error boundary, global error document and static
loading skeletons; a per-request nonce CSP from `proxy.ts` with static security headers, same-origin checks on
mutations, 16 KiB bodies and in-process rate limits; a daily GitHub Actions pipeline and alerts run that persist
crawl state, verification events, scholarships, review items and rollover; a deterministic same-host Edinburgh
extractor that grew the catalogue to 47 live awards; a deployment check with an explicit HSTS preload opt-in and a
vendor-neutral guide; and a browser gate on Chromium and WebKit plus a fresh-clone proof. Gate: typecheck, lint,
contrast (4), 111 files/777 tests, build (23 routes + proxy), 78/78 Playwright with axe on both engines,
Lighthouse `/` 0.97 and detail 1.0, `pnpm check:fresh-clone`, `pnpm prepush:check`; commits `8c70425`…`f35df46`;
tag `v1.0.0` on the merge to `main`.

Risks: the catalogue is 47 against the 60 plan target and growth is limited to the approved Edinburgh host; 11
near-duplicate review items remain pending in `review_queue`; email verification and password reset are still off,
so sign-up does not prove address ownership; `profiles`/`applications`/`saved_filters` `user_id` columns carry no
foreign key; rate limits are per process, reminders stop at 50 per run, and mail uses the console transport unless
Resend is configured; the matcher still ignores institutions, tags, language and (because no award states them)
disciplines; no hosting vendor has been chosen, so `NEXT_PUBLIC_SITE_URL`, `BETTER_AUTH_SECRET` and the cron
secrets exist only as documentation and local values; and the Lighthouse numbers are single runs on this machine.
Blocked: nothing.

## Verification Log

CR-17 step 8 — global-wave source research findings (2026-12-23):

- Docs-only deliverable: `docs/cr-17-global-sources.md` records 2026-12-23 one-off robots.txt/ToS research
  across national portal seeds, portal listing/terms pages and a 221-host university scan (at most 2 detail
  pages sampled per host). Wave 1 `G-01`–`G-04` recommended pending sign-off (G-03/G-04 conditional); excluded
  `www.studyintaiwan.org`, deferred/low-yield and blocked hosts, university feasibility signal documented.
  No host enabled: `GENERIC_HOST_CONFIGS` remains 15 US configs, `sources.seed.yaml` remains 18 approved
  sources, live catalogue **186** with 0 pending review rows.
- `pnpm prepush:check` → PASS before push.
- Latest code/test baseline remains **131 files/974 tests**; typecheck, lint, test and build were not re-run
  for this docs-only commit.

CR-17 step 8 — US Wave 1 live batches, extraction guards and queue resolution (2026-12-23):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm test` → PASS — **131 files/974 tests**;
  `pnpm --filter @bursary/pipeline build` → PASS. Prettier run on the 13 changed pipeline files.
- Live US batches after cleanup: batch 1 (5 sources) 93 crawled, 92 parsed, 1 failed (CFWV 404), 43
  candidates, 41 accepted, 1 duplicate, 1 review item, 7 cycles; batch 2 (5 sources) 78 crawled, 77 parsed,
  1 skipped, 0 failed, 39 candidates, 36 accepted, 1 duplicate, 2 review items, 14 cycles; batch 3 (5
  sources) 82 crawled, 80 parsed, 2 failed (ORISE 403, UTK `/ut-tri-star/` 404), 31 candidates, 29 accepted,
  1 duplicate, 1 review item, 16 cycles; HESC/MHEC reload 45 crawled, 45 parsed, 0 failed, 30 candidates,
  29 accepted, 0 duplicates, 1 review item, 8 cycles.
- `review resolve --actor cr-17`: 3 approved → published `tuition-assistance-program-tap`,
  `non-academic-research-internships-graduate-students-in-hydrogen-and-fuel-cell-technologies-hydrogen-intern-supplemen`
  and `out-of-state-volunteer-scholarship`; 1 merged (base INTERN DCL, no catalogue change).
  `review list --status pending` → "No pending review items." Neon: 8 migrations, **186** live awards
  (22 seed + 35 Edinburgh + 21 DAAD + 108 US), 0 pending `review_queue` rows.
- `pnpm prepush:check` → PASS before push.

CR-17 step 8 — manual redirect robots check (2026-12-22):

- `pnpm typecheck` → PASS; `pnpm exec vitest run packages/pipeline/src/crawl.test.ts
  packages/pipeline/src/fetch/document.test.ts packages/pipeline/src/job` → PASS — **5 files/26 tests**
  (disallowed redirect target is never requested, cross-host target robots fetched first, body kept when
  allowed, manual mode + Location).
- `pnpm lint` → PASS (exit 0); `pnpm test` → PASS — **131 files/955 tests**.
- `pnpm prepush:check` → PASS before push.
- Supersedes the post-fetch check in `bf40ffe` (D070 amended). No schema or dependency change.

CR-17 step 8 — live batch compliance fix and first NSF batch (2026-12-22):

- Live `pnpm --filter @bursary/pipeline start job --json --source us-nsf-funding` → 17 crawled, 17 parsed,
  0 failed, 11 candidates, 8 accepted, 1 duplicate, 2 review items, 0 rejected, 9 rollover changes; the run
  fetched `/funding/opportunities/cise` which redirected same-host to the disallowed query listing
  `/funding/opportunities?sort=…`.
- `pnpm exec vitest run packages/pipeline/src/crawl.test.ts` → PASS — 8 tests (new regression: 202 same-host
  redirect to a robots-disallowed query path keeps no body/hash and reports the redirect error).
- `pnpm exec vitest run packages/pipeline/src/review/queue.test.ts apps/web/src/search/query.test.ts` → PASS —
  13 tests after updating the effort facet assertion for nullable effort (silent rows excluded; status covers the
  filtered total).
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm test` → PASS — **131 files/954 tests**.
- `pnpm prepush:check` → PASS before push.

CR-17 step 8 (enablement) — signed-off US Wave 1 hosts configured and enabled (2026-12-22):

- Enabled all 15 approved Wave 1 hosts (`US-01`…`US-15`): 15 per-host configs under
  `packages/pipeline/src/extract/generic/hosts/`, `GENERIC_HOST_CONFIGS` routed to `US_HOST_CONFIGS`, and 15
  approved entries added to `packages/pipeline/sources.seed.yaml` (18 total). Enable-time robots.txt/terms
  re-check with `BursaryBot/0.1` recorded in each source; UGA and UTK adopt the orphan `Crawl-delay: 10`
  (`rate_limit_ms: 10000`); Iowa's hub URL corrected; excluded hosts omitted.
- `pnpm exec vitest run packages/pipeline/src/extract/generic packages/pipeline/src/normalize/effort.test.ts`
  → PASS — 12 files/78 tests.
- `pnpm exec vitest run packages/pipeline/src/sources.test.ts packages/schema/src/contracts.test.ts` → PASS —
  24 tests (18 sources, 15 US, 2026-12-20 approvals, 10,000 ms UGA/UTK delays, corrected Iowa URL).
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm test` → PASS — **131 files/953 tests** (pipeline 49 files/350).
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**, unchanged route set.
- `pnpm prepush:check` → PASS before push (see staging note).
- No schema or dependency change; Neon baseline remains 8 migrations and 78 live awards with 0 pending review
  rows. Live US batches and queue resolution have not yet run in this step.

CR-17 step 7 — US source research findings (2026-12-20):

- Docs-only deliverable: `docs/cr-17-us-sources.md` records 2026-12-20 one-off robots.txt/terms research for US
  candidates: 15 Wave 1 recommendations (pending sign-off), deferred federal/state/university tables, five
  excluded for terms, and blocked/unavailable findings. No host enabled; `GENERIC_HOST_CONFIGS` empty and
  `sources.seed.yaml` unchanged; no code, schema or dependency change.
- `pnpm prepush:check` → PASS before push.
- Latest code/test baseline remains **130 files, 934 tests**; typecheck/lint/test/build were not re-run for this
  docs-only commit.

CR-17 step 6 — crawl scale and sharding (2026-12-20):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm exec vitest run packages/pipeline` → PASS — **48 files, 331 tests** before the added discovery case,
  then the focused `discovery.test.ts` run → PASS **2 tests** (the new Neon-guarded run with `maxPages: 1`
  crawls only the entry page and writes no scholarship).
- `pnpm test` → PASS — **130 files, 934 tests**.
- `pnpm prepush:check` → PASS before push.

CR-17 step 5 — review option B (2026-12-20):

- `pnpm db:generate` → migration `0007_omniscient_spectrum.sql` creates `catalogue_merges` with two foreign
  keys (scholarship cascade, source set null), a unique `(scholarship_id, candidate_url)` index, an audit index
  and checks on reason, similarity range and text lengths; `pnpm db:migrate` → `PASS: migrations applied`.
- Live Neon read: **8** applied migrations, **78** non-deleted awards, `catalogue_merges` present, **0**
  pending `review_queue` rows.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm exec vitest run packages/pipeline` → PASS — **47 files, 325 tests** (4 provider-gated dedupe cases;
  queued snapshot fields and duplicate similarity in the offline chain; transactional approval publishes the
  candidate with rollover/cycles/evidence, suffixes a colliding slug, refuses an already-published canonical URL
  and an unreadable payload while leaving the row pending; canonical-URL merge audit and idempotent trigram
  insert on Neon).
- `pnpm test` → PASS — **129 files, 927 tests**.
- `pnpm prepush:check` → PASS before push.

CR-17 step 4 — `parse5` generic reader and routing (2026-12-20):

- `pnpm install --frozen-lockfile` → PASS (lockfile adds `parse5@8.1.1` only).
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm exec vitest run packages/pipeline` → PASS — **47 files, 316 tests** (generic reader unit suites for
  config, selector, page, discovery, levels, deadline, amount, eligibility, inference and the main fixture,
  plus shared claim/date/registry coverage: US-style fixture verifies `$25,000`/USD, `dayFirst: false` date
  `03/04/2027` → `2027-03-04`, `ug`+`pg` levels, `U.S.` citizenship/residency, China exclusion, study country
  rule, merit/need, `annual` recurrence and silent effort `null` with `outcome: "verified"` and no removed
  evidence; value-text-only and stated-effort cases; no-level/no-value/no-required-selector skips;
  content-region evidence scope excludes nav `$99,000`/PhD/personal-statement noise; page-text fallback;
  offline `runEndToEnd` acceptance; routing precedence and generic discovery).
- `pnpm test` → PASS — **129 files, 918 tests** after adding the existing `{ timeout: 30_000 }` harness budget
  to the nine remaining remote-Neon `describe.skipIf(!ready)` suites (cold Neon connections exceeded the 5 s
  default under parallel workers; repeated timed-out runs passed 129/129 at a 30 s timeout).
- `pnpm prepush:check` → PASS before push.

CR-17 step 3 — verifier/extractor policy (2026-12-19):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm test` → PASS — **119 files, 858 tests** (12 new cases: value-text claim check, verifier accepts
  verbatim `value_text` / drops mismatched or missing `value_text` / rejects no stated value / accepts silent
  effort, scoring value-text verified and unpriced rejected, shared phrase helper, Edinburgh silent effort +
  value text + no-value skip + historical/add-on refusal, DAAD silent effort + value text + no-level/no-value
  skip + value-section-only phrase).
- `pnpm prepush:check` → PASS before push.

CR-17 step 2 — contracts and migration (2026-12-19):

- `pnpm db:generate` → migration `0006_curved_odin.sql` drops NOT NULL on `scholarships.effort`, adds nullable
  `scholarships.value_text text`, and adds `scholarships_value_text_length`
  (`IS NULL OR char_length <= 300`); `pnpm db:migrate` → `PASS: migrations applied`.
- Live Neon schema read: 7 applied migrations, `effort` nullable user-defined enum, `value_text` nullable text,
  constraint present; 78 live awards, 0 unknown-effort and 0 value-text rows at this step.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm test` → PASS — **119 files, 846 tests** (new cases: seed schema silent effort/`value_text` validation,
  evidence keys, report unknown effort, meter/card/detail/OG text-value and silent-effort display).
- `pnpm prepush:check` → PASS before push.

Release v1.1.0 — final live verification, scheduled jobs and tag (2026-12-19):

- Render's free-tier incident (`Free services not spinning up and delayed deploys for new free services`,
  2026-12-18 17:31–21:48 UTC, all regions) made the first post-merge fetch answer `502` with
  `x-render-routing: no-deploy` even though the deploy log reported `next start` ready on port 10000. The
  incident was resolved at 21:48 UTC; after recovery the app answered on the branch code.
- Live app (`https://bursary-s0yy.onrender.com`): `/` 200 with a fresh per-request nonce CSP, HSTS without
  `preload`, canonical and `og:url` on the Render origin; `/sitemap.xml` 79 URLs (the index plus 78 awards) and
  `/robots.txt` naming the Render sitemap with six disallows; `/s/great-scholarships-2027` 200 with
  `MonetaryGrant` JSON-LD; OG card 200 `image/png` cached `s-maxage=86400`; unknown slug and unknown path 404;
  a bad password answers 401 (origin trusted); a `playwright-live-*@example.org` sign-up returned 200 with a
  session cookie, signed-in `/onboarding` 200 now renders `id="institutions"` and "Languages you study in"
  (the CR-16 branch code), `/matches` and `/tracker` 200, sign-out 200; `cleanup-e2e` deleted the account and
  rate-limit rows (0 users, 0 test rows).
- Landing page (`https://archanagaur175-glitch.github.io/bursary/`): 200 with the call to action pointing at
  `https://bursary-s0yy.onrender.com`, no `__LIVE_APP_URL__` sentinel, the meta CSP, no script tag, and
  `styles.css`/`icon.svg` 200. Workflow `50346966880` (Landing page) succeeded on `c4616c7`.
- Post-merge CI run `50346968415` on `c4616c7`: **success** — Verify (typecheck, lint, contrast, 119 files/838
  tests, build, secret scan) and Browser (migrate, seeds, Playwright 78/78 with axe, Lighthouse).
- First scheduled jobs run on `main` (`50477918497`, 2026-12-19 10:46 UTC) succeeded with the repository
  secret: pipeline 3 sources, 152 crawled, 150 parsed, 2 failed (DAAD entry HTTP 503, known AHRC dead link
  404), 40 candidates, 1 accepted, 39 duplicates, 0 rejected, 0 review items, 9 rollover changes; accepted
  `john-fisher-high-performance-computing-hpc-masters-scholarships`. Alerts: 0 due reminders and 0 digest
  filters (no accounts), console transport. Live Neon after the run: **78** non-deleted awards (22 seed + 35
  Edinburgh + 21 DAAD), 6 migrations, 0 users.
- Tag `v1.1.0` (annotated, tag object `f09a181`) is on merge `c4616c7` and was pushed to `origin`.
- Docs-only follow-up `ff9bbb9` recorded the live verification in `STATUS.md`, `DECISIONS.md` (D063) and
  `README.md` (catalogue 78); its push-to-main CI (`50518806292`) is **success** (Verify and Browser) and the
  Render redeploy answered `/api/auth/ok` 200. No code, schema or dependency change; the Pages workflow was not
  re-triggered because no site or workflow path changed.

Release v1.1.0 — CR-14 live deployment and release gate (2026-12-18):

- Human setup: Render web service created for `archanagaur175-glitch/bursary`, tracking `main` (free instance,
  Node 22, health check `/`, build `corepack enable && pnpm install --frozen-lockfile && pnpm build &&
  pnpm db:migrate && pnpm db:seed:taxonomy && pnpm db:seed:scholarships`, start `pnpm start`), with
  `DATABASE_URL` (the same Neon database: 77 live awards, 6 migrations, 0 users), `BETTER_AUTH_SECRET` and
  `NEXT_PUBLIC_SITE_URL=https://bursary-s0yy.onrender.com`, no `HSTS_PRELOAD`; repository secret `DATABASE_URL`,
  repository variable `NEXT_PUBLIC_SITE_URL`; GitHub Pages enabled with Source: GitHub Actions. The first build
  was `main` at `11d733e`; after `NEXT_PUBLIC_SITE_URL` was added a rebuild with cleared cache was required
  because the value is inlined at build time (the earlier restart kept `http://localhost:3000`).
- Live app verified before the release merge (`https://bursary-s0yy.onrender.com`): `/` 200 with a fresh
  per-request nonce CSP, security headers and HSTS without `preload`; canonical, `og:url`, `/sitemap.xml`
  (78 URLs) and `/robots.txt` on the Render origin; 77 live awards (24 per page, 4 pages);
  `/s/great-scholarships-2027` 200 with `MonetaryGrant` JSON-LD; OG card 200 `image/png` cached
  `s-maxage=86400`; unknown slug and unknown path 404; `/api/auth/ok` 200; `/api/auth/sign-in/email` answers
  401 (not 403) so the origin is trusted; a `playwright-live-*@example.org` sign-up returned 200 with a session
  cookie, signed-in `/onboarding`, `/matches` and `/tracker` 200, sign-out 200, then `cleanup-e2e` deleted the
  account and rate-limit rows (0 users). The build running then was `main` (`11d733e`) code; the release merge
  redeploys the branch code.
- Local release gate on this docs commit: `pnpm typecheck` PASS; `pnpm lint` PASS; `pnpm check:contrast` PASS (4);
  `pnpm test` PASS — **119 files, 838 tests**; `pnpm build` PASS — **23 routes plus `ƒ Proxy (Middleware)`**;
  `pnpm exec playwright test` PASS — **78/78** in 1.3 min (Chromium + WebKit); `node scripts/lighthouse.mjs`
  PASS (exit 0, empty assertion log; a first run exited 1 with an empty `assertion-results.json`, the immediate
  rerun was clean) — `/` performance 0.97, accessibility/best practices/SEO 1.0 (LCP 1221 ms, TBT 12 ms, CLS 0,
  TTFB 340 ms), detail page 1.0 across all four (LCP 211 ms, TBT 4 ms, CLS 0, TTFB 722 ms); `pnpm prepush:check`
  PASS.
- Pending in this commit: merge `release/1.1.0` to `main` with `--no-ff`, Render redeploy of the branch code,
  Pages workflow publish, final fetch of both URLs and tag `v1.1.0`.

CR-14 implementation — landing page, Pages workflow, Render/Pages docs (2026-12-18):

- Added `site/index.html`, `site/styles.css`, `site/icon.svg` (one HTML file, one CSS file, exact copy of
  `apps/web/app/icon.svg`, meta CSP, no JavaScript, no inline styling, no external runtime requests).
- Added `scripts/pages-site.mjs` (validates `NEXT_PUBLIC_SITE_URL` as an https origin and replaces the single
  `__LIVE_APP_URL__` sentinel; refuses missing, http, path/query/fragment and credential values) and
  `.github/workflows/pages.yml` (push `main` paths + `workflow_dispatch`, `pages: write`/`id-token: write`,
  `github-pages` environment, official configure/upload/deploy Pages actions, upload path `site`, repository
  variable injection).
- `docs/deployment.md` gains **Render web service** and **Landing page (GitHub Pages)** sections plus cold-start
  and Pages limits; `README.md` layout/deployment updated; D063 recorded. No `render.yaml`, dependency, schema or
  product-code change.
- `tests/pages-site.test.ts` → PASS, 8 cases (site file layout/icon copy, meta CSP/no-JS/no-inline rules,
  placeholder rendering refusal, https-origin validation, Pages workflow triggers/permissions/actions/upload).
- Manual helper check: `NEXT_PUBLIC_SITE_URL=https://bursary.example/ node scripts/pages-site.mjs <temp copy>`
  wrote `href="https://bursary.example"` and removed the sentinel; unset env exited 1 with
  `FAIL  NEXT_PUBLIC_SITE_URL is not set`.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **119 files, 838 tests**.
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**.
- `pnpm prepush:check` → PASS (run before commit/push).
- Live fetch of the Render app and the GitHub Pages URL is pending the human steps recorded in Open Questions;
  Playwright and Lighthouse were not re-run for this static/docs-only commit (no product code changed).

CR-16 item 3 — mail configuration and docs (2026-12-18):

- `.env.example` and `docs/deployment.md` updated only; `apps/web/src/mail/mailer.ts` and
  `scripts/deployment-rules.mjs` already implement the both-or-neither rule and the console fallback (8 existing
  mailer cases and the deployment-config half-pair cases cover them).
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm test` → PASS — **118 files, 830 tests**.
- No build/e2e re-run required for docs-only change; the code path was unchanged from step 5's 78/78 Playwright
  run. `pnpm prepush:check` → PASS.

CR-16 step 5 — patched esbuild override (2026-12-18):

- `pnpm install` → PASS; `pnpm install --frozen-lockfile` → PASS. Lockfile diff removes all `@esbuild/*@0.18.20`
  snapshots and adds `overrides` + `@esbuild-kit/core-utils>esbuild: 0.25.12` (unrelated packages unchanged).
- `pnpm why esbuild -r` → two versions only: `0.25.12` (shared by drizzle-kit and `@esbuild-kit/core-utils`) and
  `0.28.2` (root devDependency/tsx/vite); no `0.18.20`.
- `pnpm audit --prod` → PASS: "No known vulnerabilities found" (previously 1 moderate GHSA-67mh-4wv8-2f99).
- `pnpm db:generate` → PASS: drizzle-kit started with the override and reported "No schema changes, nothing to
  migrate" (git status stayed limited to `pnpm-lock.yaml` and `pnpm-workspace.yaml`).
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **118 files, 830 tests**.
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**.
- `pnpm exec playwright test` → PASS — **78/78** in 1.3 min; teardown left 0 test rows.
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1.2 s, TBT 10 ms, CLS 0, TTFB 330 ms); the detail page scored 1.0
  across all four (LCP 0.2 s, TBT 10 ms, CLS 0, TTFB 290 ms).
- `pnpm prepush:check` → PASS.

CR-16 step 4 — profile institutions and study languages in the matcher (2026-12-18):

- `pnpm db:generate` → migration `0005_fluffy_skreet.sql` adding `profiles.institutions text[]` and
  `profiles.study_languages text[]`; `pnpm db:migrate` → PASS: migrations applied.
- Live Neon verified: 6 applied migrations, both array columns present, 77 live awards, 0 users, 0 profiles,
  0 applications, 0 `rate_limits` rows.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **118 files, 830 tests** (16 new cases: schema profile input/stored, form newline
  splitting and language validation, options labels, profile form controls, `languageName`, profile action
  payload, profile query round-trip, matcher weights/reasons for institution and language, blank-profile list
  handling, match summary fixtures and Neon candidate query mapping).
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**.
- `pnpm exec playwright test` → PASS — **78/78** (Chromium + WebKit, axe included) in 1.3 min; teardown left
  0 test users, profiles, applications and `rate_limits` rows.
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1.2 s, TBT 10 ms, CLS 0, TTFB 320 ms); the detail page scored 1.0
  across all four (LCP 0.2 s, TBT 10 ms, CLS 0, TTFB 270 ms).
- `pnpm prepush:check` → PASS (re-run before commit/push).

CR-16 step 2 — shared Postgres rate limits (2026-12-18):

- `pnpm db:generate` → migration `0004_outstanding_power_pack.sql` creating `rate_limits` with composite PK
  `(scope, bucket)` and `rate_limits_reset_at_idx`; `pnpm db:migrate` → PASS: migrations applied.
- Live Neon schema and counts verified: four non-null columns (`scope`, `bucket`, `count`, `reset_at`), PK present,
  0 `rate_limits` rows, 0 test buckets, 77 live awards, 0 users.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **118 files, 814 tests** (new `rate-limit.test.ts` with 2 pure decision + 4 Neon cases and
  2 new profile action cases; 4 old in-memory limiter cases removed from `security.test.ts`; authorization suites
  clear `rate_limits` rows).
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**.
- `pnpm exec playwright test` → PASS — **78/78** in 1.3 min; teardown left 0 test users and 0 `rate_limits` rows.
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1.2 s, TBT 10 ms, CLS 0, TTFB 320 ms); the detail page scored 1.0
  across all four (LCP 0.2 s, TBT 10 ms, CLS 0, TTFB 330 ms).
- `pnpm prepush:check` → PASS.

CR-16 step 1 — user foreign keys and cascade (2026-12-18):

- Orphan cleanup before migration → deleted 1 profile, 3 applications, 0 standalone reminders (the 1 orphan
  reminder cascaded with its application), 0 saved_filters/notifications/saved_scholarships; 0 orphans remain.
- `pnpm db:generate` → migration `0003_dapper_switch.sql` with six `ON DELETE cascade` FKs to `"user"("id")`.
- `pnpm db:migrate` → PASS: migrations applied. Live Neon counts after: 77 live awards, 0 users, 0 rows in
  profiles/applications/reminders/saved_filters/notifications/saved_scholarships, 0 pending review items; the
  six user FKs plus the four auth `ON DELETE cascade` FKs are present, 0 orphans.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0).
- `pnpm test` → PASS — **117 files, 810 tests** (2 new cascade/FK cases in `packages/db/src/user-cascade.test.ts`;
  the user-owned store/authorization suites now create their user rows and clean up by deleting the user).
  Two earlier full runs hit a transient `match/query.test.ts` count mismatch because a parallel pipeline test
  briefly inserts a rollover scholarship with no eligibility row; the count query now joins eligibility.
- `pnpm prepush:check` → PASS.

Release v1.1.0 — CR-15 catalogue reload, DAAD extractor and review queue (2026-12-17):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **116 files, 808 tests** (5 new test files: 8 shared text-helper, 2 EUR-claim, 14 DAAD
  across `daad.test.ts` 12 and `discover.test.ts` 2, 3 host-router cases; 4 dedupe cases landed with D056 in
  `b875711`; baseline v1.0.1 was 111/777).
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**, unchanged.
- `pnpm exec playwright test` → PASS — **78/78** (Chromium + WebKit, axe included) in 1.3 min.
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1228 ms, TBT 16 ms, CLS 0, TTFB 341 ms); the detail page scored 1.0
  across all four (LCP 216 ms, TBT 8 ms, CLS 0, TTFB 343 ms).
- Live pipeline run (diagnostic wrapper, `--today 2026-12-16`): 212 crawled, 211 parsed, 1 failed (AHRC 404),
  69 candidates, 21 accepted, 42 duplicates, 6 reviews, 0 rejected, 6 review items, 0 cycles, 9 rollover changes.
  The official `pnpm --filter @bursary/pipeline start job --json --today 2026-12-16` first failed with
  `The pipeline job failed: Error.`; the same wrapper then completed, and a second official run succeeded with
  153 crawled, 151 parsed, 1 unchanged (DAAD script 304), 1 failed, 39 candidates, 0 accepted, 39 duplicates.
- Review queue resolved via `review resolve --actor cr-15`: 5 approved (Architecture vs Music, KOSPIE Tunisia vs
  Indian IITs, Weimar postdoc vs doctoral, Summer vs Winter courses, CAS vs Rustaveli fellowship) and 1 merged
  (DAAD EPOS detail=50076777 duplicate of the seed row). `review list --status pending` → "No pending review
  items."
- Live Neon count: **77** non-deleted scholarships (22 seed `source_id IS NULL` + 34 Edinburgh + 21 DAAD), 3
  sources, 212 `source_documents`, 165 `verification_events`, 6 resolved `review_queue` rows (5 approved, 1
  merged), 0 users, 3 orphan `test-reminders-*` applications (0 matching users; for CR-16 FK cleanup).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 445 tracked text files.

Release v1.1.0 — CR-15 dedupe scoring (2026-12-16):

- `pnpm vitest run packages/pipeline/src/dedupe` → PASS — 3 files/24 tests (4 new cases: generic-word
  stripping, eight observed false-positive pairs now `new`, a changed year still `review`, and the identical
  Bseisu title at a second URL now an identity `duplicate`).
- `pnpm vitest run packages/pipeline` → PASS — **32 files/216 tests** after updating the offline near-duplicate
  fixture to "Example Global Scholarship 2028"; `pnpm --filter @bursary/pipeline typecheck` → PASS and
  `pnpm lint` → PASS (exit 0).

Release follow-up v1.0.1 (2026-12-16):

- Push-to-main CI `49613181948` on merge `39b356e` was **red**: Verify passed, Browser failed the WebKit copy of
  `e2e/auth.spec.ts` on all three attempts with `page.goto` "interrupted by another navigation". The test navigated
  while the app's own `router.refresh()` — triggered by saving, moving and removing a tracker row — was still in
  flight; WebKit cancels the hard navigation, a laptop run did not reproduce it. The fix waits for the network to
  settle and retries the navigation only for that error (`gotoAfterRefresh` in `e2e/auth.spec.ts`).
- `pnpm exec playwright test --project=webkit e2e/auth.spec.ts` → PASS **three consecutive runs** (6/6 each,
  49.9–54.6 s) after the fix.
- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm test` → PASS — **111 files, 777 tests** (one earlier
  run lost `match/query.test.ts` to a transient Neon failure; the focused suite passed 4/4 and the rerun 777/777).
- `pnpm exec playwright test` → PASS — **78/78** in 1.2 min; teardown left **0** test accounts, profiles and
  applications.
- `pnpm prepush:check` → PASS. Merged the fix branch to `main` with `--no-ff` (`5e318e9`), tagged `v1.0.1`
  and pushed `main`, the fix branch and the tag.
- Push-to-main CI `49615981916` on `5e318e9` → **PASS**: Verify success and Browser success with
  **78 passed** (1.6 min) across Chromium and WebKit.

Phase 4 P4-T10 phase gate, merge and release (2026-12-15):

- Re-verified the branch tip `f35df46` (docs-only since P4-T09): `pnpm typecheck` → PASS; `pnpm lint` → PASS
  (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **111 files, 777 tests**.
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**.
- `pnpm exec playwright test` → PASS — **78/78** (39 Chromium + 39 WebKit) in 1.2 min; teardown left **0**
  `playwright-*@example.org` accounts, profiles and applications (counted against Neon).
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1224 ms, TBT 14 ms, CLS 0, TTFB 316 ms), and the detail page scored
  1.0 across all four (LCP 206 ms, TBT 10 ms, CLS 0, TTFB 337 ms).
- `pnpm check:fresh-clone` → PASS on the P4-T09 commit (see below): no database and no secrets.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.
- Merged `phase/4-polish-testing-deployment` to `main` with `--no-ff`, tagged `v1.0.0` and pushed the branch,
  `main` and the tag.

Phase 4 P4-T09 cross-browser gate and fresh clone (2026-12-15):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **111 files, 777 tests** (2 new: a secure-request case for `isSecureRequest` and a
  workflow case proving both engines are installed; the CSP case now names the request rather than `NODE_ENV`).
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**, unchanged; no dependency or schema change.
- `pnpm exec playwright test` → PASS — **78/78** (39 cases on Chromium and 39 on WebKit) in 1.0 min. WebKit
  27.2 is installed locally and `playwright.config.ts` selects `Desktop Safari`. Teardown left **0**
  `playwright-*@example.org` accounts, profiles and applications (counted against Neon).
- WebKit's first run failed 27 cases with SSL errors: `upgrade-insecure-requests` on a plain HTTP `next start`
  rewrote every stylesheet, font and script to `https://localhost:3000`. After the request-protocol fix the
  engine ran 39/39; the skip-link and sign-in-outage specs then needed engine-aware handling on WebKit, and the
  full suite passed 78/78 with no other change.
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1266 ms, TBT 4 ms, CLS 0, TTFB 312 ms), and the detail page scored
  1.0 across all four (LCP 197 ms, TBT 5 ms, CLS 0, TTFB 133 ms).
- `pnpm check:fresh-clone` → PASS on the committed tip — a clone with no database and no secrets installed
  (9.6 s), type-checked (26.4 s), linted (7.3 s), tested (20.2 s: **98 files/719 tests passed, 13 files/58
  skipped** without a database) and built (26.8 s). The clone directory was removed on success.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.

Phase 4 P4-T08 deployment config and docs (2026-12-15):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **111 files, 775 tests** (13 new deployment-configuration cases: required values, secret
  length and non-echo, origin shape and trailing slash, mail pair, invalid `HSTS_PRELOAD`, the four preload
  branches, and two cases that import `next.config.ts` and read its headers).
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**, unchanged; the config imports the shared
  `.mjs` module without a new dependency.
- HSTS proved on real builds: the local build answered `max-age=63072000; includeSubDomains` on `/`; a build with
  `HSTS_PRELOAD=true` and `NEXT_PUBLIC_SITE_URL=https://bursary.example` answered
  `max-age=63072000; includeSubDomains; preload`. Both servers answered with a nonce CSP. The build was then
  rebuilt without the opt-in for the suite.
- `pnpm deploy:check` in a bare shell → exit 1 with exactly three problems (`DATABASE_URL`,
  `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`); with placeholder values exported → `PASS`, exit 0. No value is
  printed in either case.
- `pnpm exec playwright test` → PASS — **39/39** in 47.0 s. Teardown left **0** `playwright-*@example.org`
  accounts, profiles and applications (counted against Neon).
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1231 ms, TBT 9 ms, CLS 0, TTFB 315 ms), and the detail page scored
  1.0 across all four (LCP 200 ms, TBT 6 ms, CLS 0, TTFB 421 ms).

Phase 4 P4-T07 production dataset (2026-12-15):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **110 files, 762 tests** (27 new: 24 Edinburgh unit cases, 2 redirect-robots crawl
  cases, 1 Neon-guarded discovery run). The Edinburgh cases cover snippet-proven levels, the supplement refusal,
  both-levels and listing/no-effort skips, and discovery filtering; the discovery run crawls a discovered page
  and persists its record. The live-count web tests (`seo`, `match`, `search`) read the loader and the expected
  set in one repeatable-read transaction, and the level-facet assertion accepts a sum above the award total when
  an award states two levels. Three consecutive full runs were green after that fix; a focused discover-spec run
  first failed a hard-coded page count and passed once the spec read the stated total.
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**, unchanged; no dependency or schema change.
- `pnpm exec playwright test` → PASS — **39/39** in 43.3 s. Teardown left **0** `playwright-*@example.org`
  accounts, profiles and applications; the **11** pending `review_queue` rows are the live run's, not test rows
  (counted against Neon).
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1224 ms, TBT 9 ms, CLS 0, TTFB 317 ms), and the detail page scored
  1.0 across all four (LCP 200 ms, TBT 5 ms, CLS 0, TTFB 230 ms). A first run exited 1 with an empty
  `assertion-results.json` and no failing assertion; the immediate rerun was clean.
- Live run `pnpm --filter @bursary/pipeline start job --json` (asOf 2026-12-14) → **152** pages crawled, **151**
  parsed, **1** failed (HTTP 404 `…/uk-eu/research-councils/ahrc`), **39** candidates, **25** accepted, **3**
  duplicates, **11** pending near-duplicate review items, **0** rejected, **9** cycles; the catalogue is **47**
  live awards (22 seed + 25 Edinburgh) and rollover closed the seed's passed `2026-12-08` deadline. Neon holds
  3 `sources`, 47 live `scholarships`, 152 `source_documents`, 39 verified + 2 unreachable events, 11 pending
  review items and 0 test accounts/applications. The two earlier runs' Edinburgh rows, events, review items and
  crawl state were deleted first, because a corrected extractor cannot re-insert an existing URL.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only (421 tracked text files).

Phase 4 P4-T06 scheduled jobs (2026-12-15):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **108 files, 735 tests** (14 new: 3 job-argument, 2 source-row/classification, 1
  Neon-guarded full pipeline run, 5 digest cadence, 1 Neon-guarded digest send/skip/retry, 2 cron-workflow
  cases). Two earlier full runs failed the existing tracker store suite because the new job test's transient
  award slug sorted before the seed awards while the tracker suite picked the first dated award; the clone is
  now titled `Zz Job Test …` (slug last), the two suites were run together green, and the full suite then
  passed 108/108. Earlier focused runs hit the default 5 s timeout on the two new database tests; both suites
  now carry the 30 s harness timeout used by the other remote-Neon suites. One later run after Prettier formatting
  lost 11 database tests across 6 files to Neon; the immediate rerun passed 108/108 with no code change.
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**, unchanged; no page was added.
- `pnpm exec playwright test` → PASS — **39/39** in 51.7 s. Teardown left **0** `playwright-*@example.org`
  accounts, profiles and applications, and **0** `review_queue` rows (counted against Neon).
- Manual `pnpm job:alerts` → bundled `apps/web/.jobs/alerts.mjs` with esbuild and ran: reminders due 0 / sent 0
  / failed 0, digest filters 0 / sent 0 / skipped 0 / failed 0 (no enabled filters in the dev database).
- Manual `pnpm --filter @bursary/pipeline start job --json --today 2026-01-01` → **3 sources** registered and
  crawled, all **parsed** (HTTP 200; hashes `74a944…` EACEA, `9a4771…` DAAD, `d374f7…` Edinburgh), **0
  candidates** with `MockExtractor([])`, **0** rollover changes at the frozen `--today` (the seed's passed
  `2026-12-08` deadline is left for the first real cron run; the rollover write path is proved by the test).
  Neon afterwards holds 3 approved `sources`, 3 `source_documents`, an empty `review_queue` and no test rows.
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1223 ms, TBT 0, CLS 0, TTFB 237 ms), and the detail page scored
  1.0 across all four (LCP 190 ms, TBT 1 ms, CLS 0, TTFB 195 ms). A first run exited 1 with an empty
  `assertion-results.json` and no failing assertion; the immediate rerun was clean.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only (402 tracked text files before the
  commit).

Phase 4 P4-T05 security: headers, CSP, origin checks, rate limits (2026-12-14):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **104 files, 721 tests** (15 new: 12 security unit cases, 2 authorization boundary
  cases, 1 schema configuration case).
- `pnpm build` → PASS — **23 routes plus `ƒ Proxy (Middleware)`**; every page is `ƒ` because the root layout
  reads `headers()`, `icon.svg` and `robots.txt` remain `○`.
- `pnpm exec playwright test` → PASS — **39/39** in 37.9 s (3 new security cases: static headers on `/`,
  `/sign-in` and an unknown path; a fresh nonce per response with the theme script stamped; catalogue
  hydration and theme toggle with no CSP console violation). The palette's hydration race was removed by one
  shared retry helper. Teardown left **0** users, profiles, applications, tasks, notes, reminders, saved
  filters and digests and **0** `review_queue` rows (counted against Neon).
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1220 ms, TBT 0, CLS 0, TTFB 270 ms), and the detail page scored
  1.0 across all four (LCP 196 ms, TBT 0, CLS 0, TTFB 194 ms). A first run read best practices 0.96 because
  Chrome logged Zod's blocked `Function("")` probe; `zod.ts` now disables the JIT (build re-run) and the
  rebuilt run is clean.
- Manual CSP check with the built server: `/` and `/sign-in` logged **0** `ContentSecurityPolicyIssue`
  entries after the Zod change (1 eval violation before it).
- `pnpm audit --prod` → 1 moderate, GHSA-67mh-4wv8-2f99 in `esbuild <=0.24.2` through
  `better-auth > drizzle-kit > @esbuild-kit/esm-loader`; the advisory affects the esbuild dev server only and
  no dependency was changed.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.

Phase 4 P4-T04 error, empty and loading states (2026-12-14):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **102 files, 706 tests** (13 new: 6 loading surfaces, 2 route-error, 2 global-error,
  2 not-found, 1 sign-in source case). Two earlier full runs lost 31 then 27 database tests to the 5 s default
  timeout while `pnpm db:ping` passed and a single search suite passed 7/7; the green rerun took 11.8 s. The
  three `review_queue` rows left by those interrupted runs (notes "created by a test") were deleted; 0 remain.
- `pnpm build` → PASS — **23 routes**, with `/` still `ƒ` and `○ /_not-found`; no new page beyond the moved
  catalogue group.
- `pnpm exec playwright test` → PASS — **36/36** in 42.1 s (4 new states cases: the custom 404 with axe, the
  same 404 for an unknown slug, the streamed loading skeleton in `/` HTML, and an aborted sign-in request that
  keeps the retry enabled). Teardown left **0** users, profiles, applications, tasks, notes, reminders, saved
  filters and digests (counted against Neon).
- `node scripts/lighthouse.mjs` → PASS (exit 0) with an empty assertion log — `/` scored performance 0.97,
  accessibility/best practices/SEO 1.0 (LCP 1181 ms, TBT 4 ms, CLS 0, TTFB 316 ms), and the detail page scored
  1.0 across all four (LCP 195 ms, TBT 0, CLS 0, TTFB 147 ms). An earlier run's detail page read 0.90 only
  because that request waited 19.1 s on the database (TTFB) while its LCP stayed 165 ms; the rerun cleared it.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.

Phase 4 P4-T03 SEO — sitemap, robots, canonicals, OG (2026-12-14):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **101 files, 693 tests** (11 new: 5 sitemap, 3 robots, 1 Neon-backed live-row check,
  2 OG cases).
- `pnpm build` → PASS — **23 routes**, adding `○ /robots.txt`, `ƒ /sitemap.xml` and the existing
  `ƒ /s/[slug]/opengraph-image`; the build stayed database-free (the sitemap is force-dynamic).
- Manual check on the built server: `/robots.txt` 200 (181 bytes with the six `Disallow` lines and the sitemap
  URL), `/sitemap.xml` 200 `application/xml` (4295 bytes, 22 awards plus `/`, `Cache-Control` `s-maxage=3600,
  stale-while-revalidate=86400`), `/s/<slug>/opengraph-image` 200 (74 kB, `s-maxage=86400,
  stale-while-revalidate=604800`), unknown-slug card 404 with no cache header; `/` canonical and `og:url`
  resolve to the origin root.
- `pnpm exec playwright test` → PASS — **32/32** in 36.3 s (4 new SEO cases: robots, sitemap, homepage
  canonical under a filtered URL, card cache header; the metadata unknown-slug case now asserts the card 404s).
  Teardown left **0** users, profiles, applications, tasks, notes, reminders, saved filters and digests
  (counted against Neon).
- `node scripts/lighthouse.mjs` → PASS (exit 0) — assertion log empty; `/` and the detail page both scored
  performance, SEO, accessibility and best practices 1.0, LCP 236 ms / 189 ms, TBT 0 / 0, CLS 0 / 0.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.

Phase 4 P4-T02 performance to budgets (2026-12-14):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **98 files, 682 tests** (5 new: detail, match candidates, detail application state and
  tracker latency budgets, plus the whole-account digest read).
- Measured loader averages against Neon (verbose runs): search 119.3 ms/5, detail 229.3 ms/5, match candidates
  120.9 ms/3, detail application state 148.5 ms/5, tracker 227.5 ms/3. Server averages over 5 runs on the built
  app: `/` 84 ms, `/s/<slug>` 107 ms, `/s/<slug>/opengraph-image` 153 ms.
- `pnpm build` → PASS — 21 routes, unchanged.
- `pnpm exec playwright test` → PASS — **28/28** in 46.0 s; teardown left **0** users, profiles, applications,
  tasks, notes, reminders, saved filters and digests (counted against Neon).
- `node scripts/lighthouse.mjs` → PASS (exit 0) with the hard budgets: `/` and the detail page both scored
  performance 1.0, LCP 243 ms / 194 ms, TBT 0 / 0, CLS 0 / 0, and the assertion log was empty (no failures).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.

Phase 4 P4-T01 motion polish and reduced-motion audit (2026-12-14):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **98 files, 677 tests** (3 new audit cases; the audit file is now 8 tests).
- `pnpm build` → PASS — 21 routes, unchanged; no new page or dependency.
- `pnpm exec playwright test` → PASS — **28/28** in 1.0 min on the second full run. The new motion spec proves
  `palette-in` on the default palette, `drawer-in` on the default desktop drawer, and `animationName: none` with
  capped durations under `reducedMotion: "reduce"`. The first focused rerun hit a transient Neon read failure
  ("scholarship search failed") on all three workers; `pnpm db:ping` passed immediately afterwards and the
  spec then passed 3/3 and the full suite 28/28, so it was infrastructure, not the code. Teardown left **0**
  users, profiles, applications, tasks, notes, reminders, saved filters and digests (counted against Neon).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.

Phase 3 P3-T10 phase gate, merge and tag (2026-12-13):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **98 files, 674 tests**.
- `pnpm build` → PASS — 21 routes, including `/api/applications` and its six child routes, `/filters`, `/matches`,
  `/onboarding`, `/sign-in`, `/tracker`, `/tracker/calendar.ics`, the auth handler and the intercepted drawer.
- `pnpm exec playwright test` → PASS — **25/25** in 47.9 s after one palette-timing flake on the first run; the
  accessibility spec passed 8/8 alone and the full suite 25/25 again, with no code change. Teardown left **0**
  users, profiles, applications, tasks, notes, reminders, saved filters, digests and review test rows (counted
  against Neon).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only.
- Merged `phase/3-matching-tracker` to `main` with `--no-ff` and tagged `v0.3.0`; branch, `main` and tag pushed.

Release follow-up v0.3.1 (2026-12-13):

- Push-to-main CI `49112817261` on `e0b98cf`: Verify PASS, Browser **FAIL** — every private page rendered a Next
  error page with `BetterAuthError: You are using the default secret`. The workflow set no `BETTER_AUTH_SECRET`,
  and it built with `NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000` while the Playwright suite visits and signs in
  from `http://localhost:3000`. Local Playwright passed 25/25 on the same commit because `.env` supplies a secret
  and `siteUrl()` falls back to localhost.
- Fix `fad41c7`: the browser job generates an ephemeral `BETTER_AUTH_SECRET` per run with Node's crypto and sets
  `NEXT_PUBLIC_SITE_URL=http://localhost:3000`, matching the suite and Better Auth's trusted origin. No secret
  literal is committed.
- PR #1 CI `49113591335` → PASS (Verify, End-to-end and axe **25 passed**, Lighthouse). Merged as `7770d5d`,
  tagged `v0.3.1` and pushed. Main CI `49114003526` → PASS (Browser **25 passed**, Lighthouse).
- That GitHub merge commit was authored with the account's personal email. With the human's explicit approval
  (`override rule 3`), its author and committer emails were rewritten to the noreply identity with
  `filter-branch`, the old refs and reflogs were deleted, and `main` plus tag `v0.3.1` were pushed with
  `--force-with-lease`. Rewritten commits: merge `8dc1be8`, docs `22e5077` and `78fcc35`; the tree is byte-for-byte
  the same. `pnpm prepush:check` → PASS afterwards (one noreply identity, 367 files). Rewritten `main` CI
  `49114820280` → PASS (Browser **25 passed**, Lighthouse). GitHub's PR #1 page may still display the old SHA.
- `pnpm prepush:check` → PASS before the first push — no tracked env files, noreply authors only.

Phase 3 P3-T09 authorization and ownership tests (2026-12-13):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **98 files, 674 tests** (11 new: 7 tracker route-boundary cases across twelve routes,
  3 saved-filter action cases, and 1 scoped reminder delivery that proves one account's run mails only its own
  due row while the unscoped job path reads the other).
- `pnpm build` → PASS — no new routes; the web app is unchanged apart from the tests.
- `pnpm exec playwright test` → PASS — **25/25** in 46.7 s; the suite does not change the web app. Teardown left
  **0** users, profiles, applications, tasks, notes, reminders, saved filters, digests and review test rows
  (counted against Neon).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 367 tracked text files.

Phase 3 P3-T08 admin review queue (2026-12-13):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **96 files, 663 tests** (19 new: 10 review-argument refusals, 6 output cases, 3
  Neon-guarded queue rows that prove a second resolve and a never-pending row both return null).
- `pnpm build` → PASS — the pipeline package compiles with the new `review` command; the web routes are unchanged.
- Manual CLI run against Neon: `review list` printed "No pending review items."; a temporary `manual` row was
  listed, `review resolve --decision approve --notes "…" --actor cli-check` recorded `approved`, `resolved_by`
  and `resolved_at`, `review list --status approved` showed it, and the row was deleted again. No test row
  remains.
- `pnpm exec playwright test` → PASS — **25/25** in 47.3 s; this task does not touch the web app. Teardown left
  **0** users, profiles, applications, tasks, notes, reminders, saved filters, digests and review test rows
  (counted against Neon).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 365 tracked text files.

Phase 3 P3-T07 reminder delivery and ICS export (2026-12-13):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **93 files, 644 tests** (14 new: 9 ICS CRLF/escape/fold/date/alarm, 3 reminder wording,
  2 Neon-guarded delivery that prove a refused message stays scheduled and a second run finds nothing).
- `pnpm build` → PASS — adds `ƒ /tracker/calendar.ics`.
- `pnpm exec playwright test` → PASS — **25/25** in 59.2 s. The account journey asks for due reminders and accepts
  either honest branch (nothing due, console-processed, or sent), downloads `/tracker/calendar.ics`, checks the
  calendar envelope and asserts an event exists only when the saved application states a deadline; a signed-out
  calendar request answers 401. Teardown left **0** users, profiles, applications, tasks, notes, reminders, saved
  filters and digests (counted against Neon).
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 358 tracked text files.

Phase 3 P3-T06 saved filters and alert digests (2026-12-13):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **91 files, 630 tests** (35 new: 7 saved-filter contract, 4 digest period/wording, 6
  mailer/redaction, 5 saved-filter form, 4 Neon-guarded filter store, 9 digest body/subject/period edge cases,
  plus the rewritten save-dialog assertions).
- `pnpm build` → PASS — adds `ƒ /filters`; the build stays database-free because the mailer and the filter
  store are only constructed on a request.
- `pnpm exec playwright test` → PASS — **25/25** in 49.3 s. The account journey now saves a filter from the rail,
  lists it on `/filters`, turns alerts on, records a digest through the console transport, sees the last-digest
  line and deletes the row; a signed-out `/filters` visit redirects. Teardown left **0** users, profiles,
  applications, tasks, notes, reminders, saved filters and digests (counted against Neon). One parallel run lost
  the sign-up to Neon latency while the button was still working, so the sign-up and post-onboarding navigation
  now carry a 30 s matcher budget; the journey keeps its 120 s test budget.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 351 tracked text files.

Phase 3 P3-T05 Kanban tracker (2026-12-13):

- `pnpm typecheck` → PASS; `pnpm lint` → PASS (exit 0); `pnpm check:contrast` → PASS (4).
- `pnpm test` → PASS — **86 files, 595 tests** (33 new: 9 tracker contract, 5 reminder timing, 4 column and
  view arithmetic, 2 board/list render, 6 Neon-guarded store, 1 header wrap, plus the reminder-time edge cases).
- `pnpm build` → PASS — adds `ƒ /tracker` and the six child routes under `ƒ /api/applications/[id]/*`.
- `pnpm exec playwright test` → PASS — **24/24** in 44.5 s. The account journey saves in the drawer, moves a
  stage, opens the board, adds a checklist step, ticks it, saves a note, derives a reminder (or states why one
  cannot exist), moves the card with the keyboard to Submitted, reads the same row in the list view, reloads the
  full page and removes it; a signed-out `/tracker` redirects; the phone filter-sheet test now also asserts the
  document is no wider than the layout viewport. Teardown left **0** users, profiles, applications, tasks, notes
  and reminders (counted against Neon). The journey hit the default 30 s budget once the tracker steps were
  added, so that one test carries a 120 s budget and the write assertions wait 20 s for the remote round-trip.
- `pnpm prepush:check` → PASS — no tracked env files, noreply authors only, 311 tracked text files.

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
  stage, the API is the only writer, and the deadline is copied once; D042 seven stage columns over that API,
  with child rows behind the owned application and a reminder stored as 09:00 UTC on (deadline − 7/3/1 days);
  D043 saved filters store the canonical filter, digests chain from the previous period end, and mail is one
  interface with a console default and Resend selected only by both credentials; D044 a due reminder is marked
  sent only after the transport accepts, the selection is scoped by account or read whole for the future job,
  and the calendar is a pure RFC 5545 builder over the saved deadline; D045 the admin review queue is a pipeline
  `review list|resolve` command gated by `DATABASE_URL`, not a web role, and a decision changes only the queue row;
  D046 authorization is proved at the public boundary by driving the shipped routes and server actions against Neon
  with a mocked session, and a foreign id answers exactly like a missing one.
- Phase 4 additions: D047 native dialogs name their surface with `data-motion`, all entry motion sits inside the
  `no-preference` query, and the reduced-motion proof reads Chromium's computed `animationName`; D048 the read
  paths issue independent statements together, the digest line uses `DISTINCT ON`, and Lighthouse budgets are
  errors; D049 the sitemap lists live rows with verified dates only, `/` canonicalises filtered URLs, robots
  disallows account paths, and the OG card 404s for a missing slug while a successful card is CDN-cached;
  D050 route-level 404/error/global-error/loading surfaces are product UI, skeletons are static and omit
  `id="main"`, the catalogue sits in a `(discover)` group so loading never hides a 404, one `Notice` panel serves
  outages and empty states, and an error boundary logs only name and digest; D051 a per-request nonce CSP comes
  from `proxy.ts`, mutating JSON routes require a same-origin `Origin`, bodies are capped at 16 KiB, rate limits
  are in-process fixed windows, and Zod runs jitless so the policy logs no eval violation; D052 the daily
  GitHub Actions job persists registry, database crawl state, verification events, scholarships, review items
  and rollover, and the bundled alerts run delivers unscoped reminders plus weekly period-chained digests under
  `DATABASE_URL` with a console mail fallback when Resend secrets are absent.
- Release v1.1.0 additions: D056 title similarity strips generic award words and excludes the provider, the
  duplicate band uses full-title trigram ≥ 0.9 and the review band uses `max(distinctive-word trigram,
  Jaccard)` ≥ 0.55; D057 a deterministic DAAD extractor reads the approved `www2.daad.de` detail pages via
  `scholarships.js`, every non-null claim carries a verbatim snippet, deadlines stay null, and a host router
  selects the reader in the scheduled job.
- CR-17 additions: D064 nullable `effort` + `value_text`, D065 silent effort/stated value policy, D066
  `parse5` generic reader, D067 audited merges + approving queued candidates publishes, D068 crawl caps and
  sharding, D069 15 signed-off US hosts enabled, D070 manual redirect robots check, D071 live extraction
  guards and 186 live awards, D072 global research findings pending sign-off (G-01…G-04, no host enabled).

## Open Questions

- CR-17 Wave 1 source sign-off is resolved (2026-12-20): the human approved all 15 Wave 1 US hosts
  (`US-01`…`US-15`) under the stated conditions, including noncommercial use for `hesc.ny.gov` and privacy-only/
  factual-use findings where no general ToS exists; excluded hosts stay disabled. Enable-time robots/ToS
  re-check and configs are recorded (D069). The US Wave 1 batches and queue resolution completed 2026-12-23
  with **186** live awards (108 US) and 0 pending review rows.
- **CR-17 blocker (2026-12-23):** the catalogue is **186** live awards against the **2,000** target, a gap of
  **1,814**. Global-wave source research is now delivered in `docs/cr-17-global-sources.md` and awaits explicit
  human sign-off before any host is enabled (rule 5): Wave 1 recommends **G-01**
  `internationalscholarships.dhet.gov.za`, **G-02** `oead.at`, **G-03** conditional `www.educanada.ca` (its
  "Copyright and permission to use" wording still needs to be fetched and accepted at enable time) and
  **G-04** conditional `cscuk.fcdo.gov.uk` (explicit acceptance of the all-rights-reserved notice for
  factual-fields-only use); `www.studyintaiwan.org` is excluded (copyright prohibits reuse) and
  deferred/blocked hosts stay disabled. Wave 1 yield is tens, far short of 1,814, so closing the gap needs an
  approved university/broader official-provider wave with per-host research and sign-off. Recommended default:
  approve G-01…G-04 (or its eligible subset) and authorise the university/broader official-provider research
  pass; step 9's 2,000+ row performance re-measure and step 10's release gate follow once the target is
  reached (or the human sets a different scope).
- CR-14 is resolved (2026-12-18): the human created the Render web service and enabled Pages; the app runs at
  `https://bursary-s0yy.onrender.com` (free instance, tracking `main`, `DATABASE_URL` = the live Neon database,
  `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL` = that origin) and the landing page at
  `https://archanagaur175-glitch.github.io/bursary/`. The repository holds the Actions secret `DATABASE_URL` and
  variable `NEXT_PUBLIC_SITE_URL` for the cron and Pages workflows. Remaining optional step: Resend credentials.
- P4-T07 production dataset and the CR-15 catalogue gap are resolved (2026-12-15/17): the Edinburgh extractor
  (D053) was reloaded after the dedupe fix and the DAAD extractor (D057) was added over the already-approved
  `www2.daad.de` source (`scholarships.js` → `?detail=` pages). The 60 target was passed; the live catalogue is
  now **186** awards (22 seed + 35 Edinburgh + 21 DAAD + 108 US). Growing toward 2,000 needs further approved
  hosts with signed-off robots/ToS (CR-17 global waves).
- P3-T08 admin identity is resolved (2026-12-13): the human chose the pipeline `review` CLI command, implemented in
  this task and recorded as D045. No web admin surface, role column or `ADMIN_EMAILS` allowlist exists.
- CR-16 item 3 mail credentials: the code and docs are ready; the human still needs to supply a Resend account
  (`RESEND_API_KEY` and a verified `MAIL_FROM`) and add both to the Render web service and GitHub repository
  secrets. Until then the console transport stays active and is labelled as such.
- No other blocking questions. `DATABASE_URL` is present in the user-owned `.env` and `pnpm db:ping` passes.
- Sources: 18 approved sources (3 original approved 2026-12-07 with `approved_by` and `approved_at` in
  `sources.seed.yaml` + 15 US Wave 1 hosts approved 2026-12-20); the Edinburgh approval was extended to its
  `registryservices.ed.ac.uk` 301 target on 2026-12-15, and the DAAD reader stays on the approved `www2.daad.de`
  host (entry page, script bundle and detail pages). Excluded US hosts stay disabled.
- Seed dataset: 22 verified records against a plan target of 60. Remaining gaps are sites that block automated
  fetches (Oxford, Melbourne, Monash return HTTP 403), pages that state no `effort`, and pages with no stated
  level; they stay dropped rather than guessed (CR-10 option A). The pipeline adds live records beside the seed,
  so the catalogue is 186 while the hand-verified seed is still 22.

## Change Requests (pending / approved / rejected)

- CR-17 (**approved** 2026-12-19, `APPROVED: CR-17`) — catalogue expansion to **2,000** live awards, US first
  then global. **What:** (1) add a pinned HTML parser dependency (`parse5`, MIT, pure JS) and a generic
  evidence-backed reader with per-host configs, keeping the deterministic Edinburgh/DAAD readers; (2) effort is
  preferred when stated and accepted as `unknown` when silent (never guessed; `scholarships.effort` becomes
  nullable), eligibility level must still be stated (no unknowns), and any stated value counts — numeric amount
  with currency or non-numeric text ("full tuition and fees", "stipend") stored in a new nullable
  `value_text` column with its verbatim evidence; (3) review workflow option B — auto-publish clearly new,
  auto-merge identity matches (same canonical URL, or same provider + near-identical title) with an audit
  record, uncertain middle band to the queue, and approving a queued candidate publishes it; different
  providers stay separate unless same canonical URL; (4) raise crawl caps and shard large crawls across jobs
  while keeping ≥1 s per host, robots and ToS sign-off per host; (5) research candidate **US** official sources,
  present robots/ToS findings to the human, enable only signed-off hosts, then global waves until ≥2,000 live;
  (6) re-measure search, `/matches`, tracker, sitemap and OG at 2,000+ rows. **Why:** the catalogue is 78
  awards from 3 hosts; the human set a 2,000 target with US priority. **Impact:** new dependency, migration for
  nullable `effort` + `value_text`, verifier/extractor/UI/matcher/dedupe/review changes, expanded source
  registry. Verification: unit tests per rule, Neon migration, real batches, ≥2,000 live count, perf budgets,
  full gate (`typecheck`, `lint`, `test`, `build`, Playwright 78/78, Lighthouse, `prepush:check`).
  **Alternatives:** regex-only per-host readers (fragile at 30+ sites); numeric-only value (loses full-tuition
  awards); manual review only (bottleneck).

- CR-16 (**approved** 2026-12-16) — pay down the five recorded debts.
  **What:** (1) **Foreign keys:** migration `0003` adds `user_id` FKs to `"user"(id) ON DELETE CASCADE` for
  `profiles`, `applications`, `saved_filters`, `reminders`, `notifications` and the unused `saved_scholarships`,
  deleting orphan rows first, with teardown/tests proving the cascade. (2) **Rate limits:** move the fixed-window
  counters from process memory into a Postgres table with an atomic upsert (no new dependency), so limits hold
  across instances and restarts. (3) **Mail:** config only — when the human supplies a Resend account, set
  `RESEND_API_KEY` and `MAIL_FROM` in Render and as GitHub secrets; the existing mailer switches automatically.
  Without them the console transport stays and is labelled as such. (4) **Matcher:** the live data states no
  award `institutions`, `tags` or `disciplines`, and `language` on only 2 awards, so wiring alone yields
  "unknown". Add an `institutions` profile field + criterion, a "languages you study in" profile field +
  criterion against award `language` (not test scores), capture institutions/disciplines/language from a source
  only when its page states them, and leave `tags` until an applicant-side tag concept exists (recommended: out
  of scope, recorded as unknown rather than invented). (5) **esbuild:** override the transitive
  `esbuild@0.18.20` (`drizzle-kit → @esbuild-kit/esm-loader`) to a patched release and prove
  install/typecheck/build/test, bumping `drizzle-kit` inside the same CR if the override breaks it.
  **Why:** the human asked to fix the recorded debt alongside the deployment.
  **Impact:** schema migration + regenerated drizzle schema, profile contract/form/UI and matcher weights/tests,
  package override + lockfile; no new vendor dependency or service. Verification: migration applied on Neon
  with rollback checked, unit + Neon tests for cascade/counters/criteria, `pnpm audit` clean of the advisory, full
  gate.
  **Alternatives:** keep the items as accepted risks; Redis for rate limits (new dependency and service, would
  need its own CR); languages from test scores (no award states required scores — would be a guess).

- CR-15 (**approved** 2026-12-16) — close the catalogue gap toward 60 and clear `review_queue`.
  **Finding:** all 11 pending rows are distinct Edinburgh awards flagged by title trigram (`0.569–0.603`) against
  different awards (The Garden Scholarship vs The Glenmore Postgraduate Scholarship, Minto Scholarship vs GREAT
  Scholarships 2027, The Sibbald Scholarship vs The Glenmore…, LLM European Law vs LLM Comparative Private Law);
  two rows (`…-38` and `…-39`) carry the same Bseisu title and need a look. The dedupe band is over-flagging.
  **What:** (1) tighten title scoring so generic words (university/edinburgh/scholarship) do not create a review
  band and compare only within the same source, with unit tests for the observed pairs; (2) resolve every queue
  row with a recorded decision and note (approved for distinct awards, merged for the Bseisu pair once checked);
  (3) clear the stale evidence by deleting the 25 published Edinburgh rows, their events, queue items and crawl
  state (the documented re-insert rule), then re-run the Edinburgh job so the distinct candidates publish
  (expected ~58 of 60); (4) add a DAAD extractor over the already-approved DAAD source (`scholarships.js`),
  reading subject/institution/language facts when stated, to pass 60 from real sources under the same evidence
  rules; (5) end with `review list --status pending` empty and the catalogue count stated from a live query.
  **Why:** the human asked to fix the catalogue gap and the pending review items.
  **Impact:** pipeline code + tests; a destructive reload of the pipeline's own rows in the dev database (seed
  and accounts untouched); no schema change. Verification: unit cases, live run output, counts, full gate.

- CR-14 (**approved** 2026-12-16) — deploy the app to Render and publish a landing page on GitHub Pages.
  **What:** (1) run `apps/web` on a Render Node web service as built (`pnpm build` → `pnpm start`, Node ≥22) with
  `DATABASE_URL`, `BETTER_AUTH_SECRET` and an https `NEXT_PUBLIC_SITE_URL`; the Resend pair optional;
  `HSTS_PRELOAD` stays off until the domain is permanently HTTPS; a `render.yaml` blueprint is added only if the
  service cannot be configured from the dashboard. (2) Set the repository secret `DATABASE_URL` and variable
  `NEXT_PUBLIC_SITE_URL` (plus the optional mail pair) so the existing daily cron really runs. (3) Add `site/`
  (one HTML page, one CSS file, the existing `icon.svg`, a meta CSP, no JavaScript) and
  `.github/workflows/pages.yml` to publish it to GitHub Pages with a link to the live app. (4) Update
  `docs/deployment.md` with the Render steps, add D056 and put the live URL in the README.
  **Why:** the human chose deployment shape A; the product needs a server for auth, Postgres reads, server
  actions and the CSP nonce, so Pages can only host the landing page.
  **Impact:** new static files and one workflow; no dependency, no schema change and no product-code change unless
  Render requires a config file. Verification: a test that the Pages workflow publishes `site/`, `pnpm prepush:check`
  (the landing page is public), and a real fetch of the app and the Pages URL. A Render plan that spins down
  between requests makes the first request slow and resets the in-process rate-limit window; that is recorded,
  not hidden. The human creates the Render account and connects the repository, because an agent cannot log in;
  enabling Pages (Source: GitHub Actions) in the repository settings is part of this CR.
  **Evidence:** the scheduled workflow's first run `49839643176` fired on 2026-12-16 at 15:58 UTC (late from its
  05:17 slot) and both jobs failed at their run step with "DATABASE_URL is not set", because the repository holds
  no Actions secret; step 2 is what makes the daily job real.
  **Alternatives:** B (static read-only catalogue on Pages: loses accounts, tracker, matching and alerts) and
  C (landing page only: the app stays undeployed) were offered and declined.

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

- Better Auth has a surface now (P3-T02) and a mail transport exists (P3-T06), but email verification and
  password reset are still off: those flows need their own templates, links and tests, which no task has owned
  yet. A sign-up therefore does not prove ownership of the address. The profile and saved-filter actions read
  the session with `getSession()` and answer with a message; `requireUser()` still has no caller.
- Better Auth trusts exactly `siteUrl()` (`http://localhost:3000` by default). A clone or deployment reached on
  any other origin — including `127.0.0.1` — must set `NEXT_PUBLIC_SITE_URL` before sign-in works; the e2e suite
  moved to `localhost:3000` for this reason.
- The onboarding form does not render language tests: a stored `languageTests` value is carried through a save,
  but there is no control to enter test scores yet. The new "Languages you study in" picker is the language of
  study (against award `language`), not test scores; the matcher still ignores language tests entirely.
- `BETTER_AUTH_SECRET` is set by the human in the Render service and lives locally in the untracked `.env`; the
  CI browser job generates an ephemeral one per run. Better Auth refuses to sign or read a session on its default
  secret in production (the v0.3.0 Browser run failed on exactly that), so a deployment must set a persistent
  secret or sessions will not work at all. `BETTER_AUTH_URL`/`baseURL` follows `NEXT_PUBLIC_SITE_URL`;
  `pnpm deploy:check` names both if they are missing (`scripts/deployment-rules.mjs`).
- `profiles.user_id`, `applications.user_id`, `saved_filters.user_id`, `reminders.user_id`,
  `notifications.user_id` and `saved_scholarships.user_id` now cascade from `"user"(id)` (CR-16 migration `0003`),
  so deleting an account removes its rows; the e2e cleanup script only deletes the user. `alert_digests.user_id`
  is still a plain text column, but its row cascades through `saved_filter_id` and its account id matches the
  owner of that filter. The dev orphans were deleted before applying the migration (0 remain).
- The applications API and its six tracker child routes now require a same-origin `Origin` header on every
  mutation (a missing or foreign origin answers 403) and cap a JSON body at 16 KiB (413). A non-browser caller
  such as `curl` must send `Origin` explicitly; a same-origin XSS could still issue an accepted request, which
  is what the CSP is for. Saved-filter, profile, digest and reminder writes are server actions: they rely on
  Next's own origin check plus a 60/min per-account budget, and carry no separate token.
- Rate limits are shared fixed windows in Postgres (`rate_limits`, `src/http/rate-limit.ts`): 120 requests/min
  per account on the JSON API, 60/min per account on server actions, 30/min per address on auth POSTs. One atomic
  upsert increments a live window or resets an expired one, so the budgets hold across instances and restarts;
  store failures fail closed (API/auth 500, actions ask to try again). Expired rows are overwritten only when
  their bucket is hit again and unused rows remain until cleaned, so the table grows with distinct buckets until a
  cleanup job exists. The auth client address comes from `X-Forwarded-For`/`X-Real-IP`, so a host that sets
  neither collapses every visitor into one bucket and a large shared network (NAT) shares the auth budget.
- The live deployment is a Render free web service tracking `main` at `https://bursary-s0yy.onrender.com`
  (`NEXT_PUBLIC_SITE_URL` set to that origin, rebuilt with a cleared cache after the value was added because it
  is inlined at build time). The free plan spins an idle instance down, so the first request waits for a restart;
  the Postgres rate-limit rows and sessions survive it. On Render Better Auth logs "Rate limiting could not
  determine a client IP and is falling back to a single shared per-path bucket": Render's proxy headers are not
  among Better Auth's trusted defaults, so Better Auth's built-in limiter shares one bucket while our own
  Postgres limiter still keys on `X-Forwarded-For`/`X-Real-IP`. Configuring `advanced.ipAddress` in
  `apps/web/src/auth/server.ts` would be a code change and need a CR. No Resend pair is set on Render or in
  GitHub, so console transport applies; `HSTS_PRELOAD` is unset.
- The landing page publishes from `site/` through `.github/workflows/pages.yml` on pushes to `main` that touch
  the site, the script or the workflow, replacing the `__LIVE_APP_URL__` sentinel with the repository variable
  `NEXT_PUBLIC_SITE_URL` at `https://archanagaur175-glitch.github.io/bursary/`. It has no JavaScript, sets no
  cookies and makes no runtime requests; the workflow fails rather than publishing a dead link if the variable
  is missing or not an https origin.
- The root layout reads `headers()` for the CSP nonce, so every HTML route is dynamic (`ƒ`), including
  `/_not-found`; `icon.svg` and `robots.txt` stay static. This is the cost of a nonce rather than a hash; a
  hash-based policy could make the shell static again.
- `style-src 'self' 'unsafe-inline'` is deliberate: Next and React write style attributes and a few style
  elements in the error documents. Tightening it needs hashes for those and a fresh audit.
- `Strict-Transport-Security` is sent from every response, including a local HTTP server (browsers ignore it
  there). `preload` is now an explicit opt-in: `HSTS_PRELOAD=true` adds it only when `NEXT_PUBLIC_SITE_URL` is
  `https`, otherwise the header omits it (D054). The value is read at build time, so changing the opt-in needs a
  rebuild; a domain should be submitted to the preload list only once it is permanently HTTPS.
- Zod's JIT is disabled in `packages/schema/src/zod.ts` because its `Function("")` probe is an eval attempt
  that a strict CSP blocks and Chrome reports. Parsing stays correct; it simply uses the interpreted path on
  both server and client at this catalogue size.
- `pnpm audit --prod` is clean after CR-16 step 5 (D061): `pnpm-workspace.yaml` overrides the transitive
  `esbuild@0.18.20` under `@esbuild-kit/core-utils` to the patched `0.25.12` that drizzle-kit already uses.
  `drizzle-kit@0.31.11` still depends on the legacy `@esbuild-kit/esm-loader`, so re-check the override when
  `better-auth`/`drizzle-kit` updates.
- Reminder delivery is scheduled: `.github/workflows/cron.yml` runs `pnpm job:alerts` daily at `17 5 * * *` and
  delivers every due reminder unscoped through `deliverDueReminders`, followed by weekly digests; the
  signed-in `deliverRemindersAction` still sends the account's own due rows on demand. A reminder that fails
  stays `scheduled` with no attempt count, and the run stops at 50 rows; a successful run through the console
  transport marks the row `sent` even though the message only reached the server log (the action says so). The
  repository holds `secrets.DATABASE_URL` and `vars.NEXT_PUBLIC_SITE_URL`; the optional
  `secrets.RESEND_API_KEY`/`MAIL_FROM` are still unset, so the console transport applies (they are needed for
  real mail); `vars.NEXT_PUBLIC_SITE_URL` sets the origin used in links and falls back to
  `http://localhost:3000`. There is no bounce, unsubscribe or in-app channel yet (`channel` is stored, only
  `email` is sent). A reminder keeps the instant derived from the saved deadline; a later
  catalogue rollover does not move it (D041).
- The calendar export is date-only and has no `VTIMEZONE`: an all-day event with an exclusive `DTEND` is read in
  the viewer's zone, which is what a deadline means, and the alarms are absolute UTC instants. There is no
  `RRULE`, no update sequence and no caching, so a client that subscribed to the URL instead of downloading it
  would poll the same file; the route is an attachment on purpose. A silent deadline is skipped, and an
  application removed from the tracker disappears on the next download.
- Alerts are scheduled too: the daily cron runs `deliverDigests`, which holds a weekly filter until its last
  sent period ended seven days ago (`digestDue`) and chains the next period from that end, so a missed day
  still covers the gap. `/filters`' Send now remains the same path on demand. A digest counts awards by
  `created_at`, so the current seed rows only enter a period close to the day they were loaded; a later seed
  run or pipeline write is what puts new rows in a future window.
- `alert_digests` has no `created_at` and a `pending` row is reported as already sent, so a process that dies
  between the insert and the mail leaves that period unsent until the row is removed. There is no retry,
  bounce or unsubscribe handling yet; a Resend failure surfaces as one generic message, and the console
  transport writes to stdout (a redacted recipient, never the body).
- `/filters` reads the saved filters and the latest sent digest per filter in parallel on every request (one
  `DISTINCT ON` query, bounded per filter) and is dynamic; the mailer kind is a local environment read.
  `/matches` scores every live award in process; its candidate load measured 121 ms at 22 rows on 2026-12-14 and
  the catalogue is now 47, so re-measure the candidate query and the ranker.
- `/tracker` reads four queries (the applications, then their tasks, notes and reminders in parallel) on every
  request and is dynamic; a board with several applications measured 228 ms average over 3 runs at this size.
  Re-measure when the boards grow.
- The authorization suite (D046) mocks `getSession`, so it proves every handler scopes by the session's
  `user_id` but not Better Auth's cookie parsing or signature check. The Playwright signed-out and signed-in
  journeys cover that boundary; a direct forgery test would need the auth route in the loop.
- A checklist item has a `due_at` column but no control sets it: the board orders by the award's deadline, not by
  task due dates. Cards in a column are client state after a reload of the server-rendered initial order, so a
  moved card lands where `groupByStage` puts it only after the next full load.
- A saved application keeps the deadline the provider stated when it was saved. A later rollover does not move
  it, so the tracker can show that snapshot beside a newer catalogue deadline; reconciling the two is a Phase 4
  decision, not a silent rewrite.
- `saved_scholarships` is unused: `applications.stage = 'saved'` is the save (D041). Drop the table in a future
  migration or give it a meaning that does not duplicate the tracker.
- `/s/[slug]` and the drawer start the detail loader and the viewer's application state together; the detail
  loader measured 229 ms and the owned-row query 149 ms average against Neon, and a server total was 107 ms
  over 5 runs. The session lookup still precedes the owned-row query on a signed-in detail visit, so the page
  waits for two latencies; the catalogue is now 78, so re-measure at the larger size.
- `/matches` scores every live award in process and shows the best 50. The candidate load measured 121 ms at 22
  rows on 2026-12-14; the catalogue is now 78, and the ranker's in-process time is not separately asserted.
  Re-measure at the larger size; a hard mismatch removes an award, while a soft preference only moves it down.
- The 9 DAAD rows that name fields carry ISCED-F broad discipline names with evidence, so the field-of-study
  criterion can score on them when a profile picks a matching broad field; the seed rows and the other live rows
  still leave it `unknown`. CR-16 step 4 wired `institutions` and "languages you study in" (D060): the profile
  stores up to 50 named institutions and 12 offered study languages, the matcher scores each as a 5-point soft
  criterion (case-insensitive institution names; language code or plain name against `eligibility.language`), and
  the DAAD reader already captures institutions/disciplines/language with verbatim evidence (DAAD states language
  on 2 rows and institutions on 1 row). Edinburgh pages state no broad discipline or language of instruction, so
  those stay unknown. `tags_required`/`tags_any` remain ignored and unknown until an applicant-side tag concept
  exists.
- The catalogue is 78 live awards (22 hand-verified seed rows with `source_id IS NULL` + 35 Edinburgh + 21 DAAD
  from the pipeline) against the 60 plan target. The seed stays 22 until more pages are fetched in-session; the
  pipeline is now the growth path for the approved Edinburgh and DAAD hosts.
- There are four shipped readers: the deterministic Edinburgh reader (D053), the deterministic DAAD reader
  (D057), the configured `GenericHtmlExtractor` (D066) and `RoutedExtractor` choosing by host (plus
  `MockExtractor`, CR-5, still used by the offline fixture chain). The generic reader starts with an empty
  `GENERIC_HOST_CONFIGS` registry so no host is enabled before its robots.txt/ToS findings are signed off.
  Edinburgh, DAAD and the generic reader skip a page that states no level or no stated value; silent effort is
  left null under CR-17. Edinburgh also refuses "to be confirmed", past-year and top-up amounts, and leaves a
  deadline with two distinct stated dates null; DAAD leaves deadlines null (the detail pages state none) and
  reads an amount only from the `Value` section with one monthly cue. Their coverage is deliberately
  conservative.
- The scheduled pipeline job persists what it can prove: registry rows in `sources`, crawl state in
  `source_documents`, one `verification_events` row per candidate plus `unreachable` events for failed or
  skipped fetches, accepted scholarships with eligibility, evidence and cycles, pending and deduplicated
  `review_queue` rows, and rollover changes. It runs `RoutedExtractor`, crawls breadth-first within each
  approved host (eight levels/2,000 pages per source per run, one limiter and robots cache per origin); a run
  can be narrowed with `--source`, `--max-pages`/`--max-depth` or split across jobs with `--shard i/n`, where
  each shard is a disjoint subset of the sorted approved source list (a single source larger than the page cap
  still needs a higher `--max-pages` or a dedicated page split, which is not implemented yet). Edinburgh
  follows funding links and DAAD follows entry → `scholarships.js` → 59 detail pages, while EACEA still crawls
  its entry page only. `--today <YYYY-MM-DD>` overrides the rollover day for a manual run. A corrected extractor
  cannot re-insert an existing URL, so a re-run needs the source's prior rows deleted first. The DAAD script
  answers 304 on a rerun, which skips discovery (no detail pages) until its `source_documents` row is removed.
  `pnpm job:alerts` bundles the web alerts entry to git-ignored `apps/web/.jobs/alerts.mjs` with esbuild and
  workspace packages external. The workflow only runs on the default branch (schedules and `workflow_dispatch`);
  its `DATABASE_URL` secret is the trust boundary, and a fork or clone can dispatch only after configuring its
  own repository secrets.
- The review CLI is read/resolve: under CR-17 option B, approving a row that carries a verified candidate
  publishes it in one transaction (canonical-URL duplicate refusal, slug allocation, rollover and cycles),
  while a manual row without a candidate and every reject/merge decision only resolve the queue row.
  `resolved_by` is a free-text `--actor` that defaults to `admin` and is not authenticated — the `DATABASE_URL`
  holder is the trust boundary, so the column records an asserted name, not a proven identity. There is
  deliberately no web admin page or role column; adding either is a new auth surface and needs a CR. Automatic
  identity merges are audited in `catalogue_merges` (one row per scholarship + candidate URL, idempotent), and a
  resolved review decision is still not consulted by dedupe, so a later re-crawl can queue the same uncertain
  near-duplicates again; approving them publishes only if the canonical URL is still unpublished.
- The Edinburgh and DAAD funding pages carry no scholarship JSON-LD, so reading them needs the deterministic
  same-host extractors (D053, D057). `parse5@8.1.1` was added under CR-17 for the generic reader (D066); any
  further parser dependency would still need a CR.
- EACEA sends no validators and Edinburgh answers `200` despite `If-None-Match`; hashing still detects change.
- robots.txt parsing and claim checks exist twice (`packages/db/src/seed/*` and `packages/pipeline/src/*`);
  consolidate when the one-off seed scripts retire.
- Normaliser choices a page can contradict: bare `$` is USD, bare `¥` is JPY, ambiguous numeric dates are
  day-first, and the country short-form list is small. Genuinely ambiguous input returns null.
- Dedupe trigrams approximate `pg_trgm`; thresholds (`0.9` duplicate, `0.55` review) are provisional. A
  fingerprint or title match now requires the same normalised provider, so a shared title across two providers
  stays separate unless the canonical URL is identical; this intentionally favours a missed merge over a wrong
  one, and cross-provider duplicates must be handled through review.
- The e2e and Lighthouse suites need a built app and a migrated, seeded database (`/` filters real rows); they
  start their own `next start` and fail honestly when the catalogue is empty or the database is unreachable.
  `@lhci/cli@0.17.0` needs Node ≥22.19.0 (local 22.22.3; the engines floor is `>=22`), and its scores are one run
  on whatever machine executes them, so treat them as a trend. `.lighthouseci/` is git-ignored; Docker is absent,
  so compose is untested locally.
- The browser suite runs on Chromium and WebKit (78/78). WebKit is the stricter engine for timing: a hard
  `page.goto` started while the app's own `router.refresh()` is in flight is cancelled by it ("interrupted by
  another navigation"), which the account journey hit only on the CI runner. `gotoAfterRefresh` waits for the
  network to settle and retries that error only; the app itself was not changed. WebKit also keeps Safari's
  Tab-to-links preference off, so the skip-link spec proves document order there rather than focus.
- pnpm 11 records a peer-provided package without its optional dependencies: `esbuild@0.28.2` (via
  `drizzle-kit → tsx`, and vite's optional peer) landed as an empty snapshot. The direct devDependency pin works
  around it; re-check a later pnpm release before unpinning, and keep `allowBuilds` in step with build scripts.
- CSS virtualization is progressive enhancement: a browser without `content-visibility` renders every row, and
  the current 48-row maximum makes the saving modest until the catalogue grows. Lighthouse measured `/` at
  performance 1.0 and LCP 243 ms on 2026-12-14 with the 22-row catalogue; re-measure the real cost when rows
  grow.
- A seed deadline that has already passed can sit beside its stored `Open now` status on the same card until
  rollover cycles are persisted (Phase 4). The two facts come from different columns; the card shows both rather
  than deriving one from the other or overwriting either.
- Canonical links, `og:url` and the JSON-LD `url` come from `NEXT_PUBLIC_SITE_URL`; unset, they fall back to
  `http://localhost:3000` (honest for local builds, wrong for a public deployment). A deployment must set it —
  `pnpm deploy:check` reports the fallback — and `pnpm build` inlines it, so changing it needs a rebuild rather
  than a restart. The Render deployment sets it to `https://bursary-s0yy.onrender.com`.
- `next/og`'s Satori build in Next 16.5 cannot parse a variable font (fontkit never reads `name`, so every
  `fvar` table throws); `src/fonts/static.ts` flattens each face to its default instance, so only the default
  weight is drawn. Drop the flattening when the renderer reads `fvar`.
- The OG card reads the database on a cache miss, including for an unknown slug (it then answers 404) and for a
  database failure (branded fallback, no cache header). A successful card sets `s-maxage=86400` with a
  one-week stale-while-revalidate window, so a CDN holds it without a per-request render; it measured 153 ms
  average over 5 runs on 2026-12-14, and the rendered PNG is ~74 kB. A browser always revalidates.
- `/sitemap.xml` is dynamic and reads every non-deleted slug on a cache miss; a CDN holds the response for an
  hour and may serve it stale for a day. A database failure answers 500 rather than a shorter list. The
  sitemap does not list private pages, and `robots.txt` disallows them as well as their own `noindex`.
- `/` canonicalises every filtered URL to the unfiltered index; only the filters that arrive as query
  parameters share that canonical, because filter state lives in the URL (D029). A future path-based filter
  route would need its own decision.
- The intercepted drawer needs JavaScript; without it a card title is an ordinary full-page link, the supported
  no-JS path. Metadata, JSON-LD and the OG card are served only by the full page, so the drawer adds no second
  record. Personal matching lives on `/matches` (P3-T03); the drawer still shows what the provider states.
- Filters on a phone need JavaScript: the rail is hidden below `lg` and the trigger opens a native dialog. The
  URL remains the source of truth, so a shared or hand-edited link still filters; only setting one needs JS.
- The header wraps onto a second row below `sm` (~76 px tall) so the wordmark, three links and two icon buttons
  fit; below ~320 px the link list wraps again. An unwrapped row widened the mobile layout viewport, which put
  the filter sheet's footer below the visible screen (D042).
- The inline theme bootstrap is a same-origin `<script>`; proxy.ts stamps the per-request CSP nonce on it, so a
  strict policy accepts it. A visitor with JavaScript disabled still keeps the light theme even when their OS
  is dark.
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
- Merge phase and fix branches locally with `--no-ff`; do not merge pull requests through GitHub's UI or API.
  Its merge commit is authored with the account's primary email unless "Keep my email addresses private" is
  enabled, which is how `v0.3.1` briefly carried a personal address (rewritten 2026-12-13). The CI browser job
  also generates an ephemeral `BETTER_AUTH_SECRET`; a deployment still needs a persistent one.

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
