# DECISIONS (ADR-lite)

Newest first. Each decision records what, why, and any consequence.

## D072 — Global-wave source research: four Wave 1 recommendations pending sign-off, one excluded, no host enabled (CR-17)

- Why: the live catalogue is 186 awards against the 2,000 target (gap 1,814), and rule 5 requires explicit
  human sign-off on a host's robots.txt/ToS findings before it is enabled. The US Wave 1 pattern needed to be
  repeated for non-US hosts, and the honest yield of each candidate had to be measured before asking for
  approval so the human is not promised a number the pages cannot support. Research also had to catch hosts
  whose copyright terms prohibit reuse rather than treating reachability as permission.
- Consequence: `docs/cr-17-global-sources.md` records the 2026-12-23 one-off research (43 national portal/agency
  seeds, 38 entry pages, 26 portal terms/listing pages, 221-host university scan with robots + home for all and
  at most 2 sampled detail pages per host) with global conditions: factual fields only, attribution and source
  link, no images/multimedia/code/long page text, same-host pages only, external/aggregator links are leads
  only, honour every Disallow/Allow rule, and at least 1 s per host or the host's larger `Crawl-delay`.
  Wave 1 recommendations awaiting sign-off are **G-01** `internationalscholarships.dhet.gov.za` (robots 200,
  `Crawl-delay: 1`, 15 disallow; terms 200, no automation/reuse prohibition found; 10 distinct current award
  articles observed; DHET relays third-party announcements so external links stay leads), **G-02** `oead.at`
  (robots 200, `*` allows `/` except `/typo3/` and `/typo3conf/`, 28 named-bot groups, no delay; imprint
  requires `© OeAD` acknowledgement, excludes multimedia/framing/database access; 65 `id="cNNNN"` panels on the
  A–Z page), **G-03** `www.educanada.ca` (robots 200 with 9 disallow; 6 programme pages, 3 with signals e.g.
  ELAP `$8,600`/4 months; **conditional** because the "Copyright and permission to use" wording was not
  captured when re-fetches timed out, so it must be reviewed at enable time) and **G-04** `cscuk.fcdo.gov.uk`
  (robots 200 empty `Disallow:`; 7 programme links with stated values `£1,712`/`£2,000`/`£622` per month;
  copyright notice all rights reserved — **conditional** on explicit human acceptance under factual-fields-only
  use). `www.studyintaiwan.org` is **excluded** because its copyrights page prohibits reuse without prior
  written authorisation. Deferred/low-yield portals, robots-blocked hosts (403/412/429/timeouts) and the 25
  university hosts showing a money+level signal on sampled pages are documented for future waves. No host is
  enabled: `GENERIC_HOST_CONFIGS` remains the 15 US configs, `sources.seed.yaml` remains 18 approved sources,
  and the live catalogue remains **186** awards with 0 pending review rows. Wave 1 yield is tens, so reaching
  2,000 requires an approved university/broader official-provider wave with per-host research and sign-off;
  any approved host still needs an enable-time `BursaryBot/0.1` robots.txt/terms re-check and a per-host
  config. Docs-only: no schema, source, code or dependency change.

## D071 — Live US extraction guards and Wave 1 result: 108 US live awards, queue cleared, gap 1,814 (CR-17)

- Why: the live US Wave 1 batches exposed misattribution risks in the generic reader before the catalogue can
  scale: conditional/capped awards were recorded as exact amounts, `health maintenance organization` read as
  a `maintenance` benefit, distant `eligible to apply` wording defeated eligibility cut-off guards, and pages
  with a label, rate or cost definition could still produce a stated value. Existing URL rows cannot be
  re-inserted, so HESC and MHEC were cleaned and reloaded after the final guards, and the queued near-duplicates
  needed human-equivalent review through the approved CLI.
- Consequence: `amount.ts` adds `whichever is less/lower`, `must/shall/may/can/will/should not exceed`,
  `cannot exceed` and `not to exceed` caps, narrows `STRONG_PROVIDER_VERB` (no `receiv*`), checks a
  comma-clipped value context (`adjusted|calculated|determined|based on` refused without a strong provider
  verb), refuses the `health maintenance organization` homonym while keeping `maintenance grant`, and
  strengthens income, promotion, example and cost-cue refusals; `text.ts` accepts `tuition expenses` and
  optional accept predicates on stated-value phrases. `deadline.ts` checks `no later than` eligibility cues
  only within a ±120-character window of a submission cue (Lafayette deadline now null; multi-date cues far
  from a date are ignored). `config.ts`/`index.ts` add title exclusion patterns (Berkeley news/announcement
  pages), ORISE's scholarships listing becomes an index path, and UTK's `tri-star-scholarships` index is
  recognised. Live US result after three batches plus the HESC/MHEC reload: 108 US live across 15 hosts
  (total catalogue 186), 0 pending review rows after 3 approvals published full-time TAP, Hydrogen INTERN and
  out-of-state Volunteer and 1 merge folded the base INTERN DCL into the INTERN Program row. Remaining gap to
  2,000 is 1,814 live awards; further enabled hosts need research and human robots/ToS sign-off. Tests:
  **131 files/974 tests**; typecheck, lint and pipeline build pass. No schema or dependency change.

## D070 — Redirects are followed manually and every hop's target is checked against robots before it is requested (CR-17)

- Why: the first live Wave 1 batch (`us-nsf-funding`) requested the allowed detail path
  `https://www.nsf.gov/funding/opportunities/cise`, which redirected same-host to the query listing
  `/funding/opportunities?sort=…` while that host's robots.txt `Disallows /funding/opportunities?*`.
  `crawlSource` previously re-checked robots only when a redirect changed host, so the disallowed listing
  body was read and recorded under the requested detail URL (HTTP 202) — a robots violation the audit caught.
  The same-origin redirect rule has to hold for every final URL, not only cross-host hops, and a disallowed
  target must not be requested at all rather than fetched and discarded.
- Consequence: `fetch/document.ts` adds `redirect?: "follow" | "manual"` and exposes `location`; `crawl.ts`
  calls `fetchDocument` with `redirect: "manual"`, follows 301/302/303/307/308 `Location` values up to 5 hops
  (same-origin or cross-origin HTTP(S) only), and checks robots for each target before requesting it: the
  cached rules on the same host, `robotsFor(nextUrl)` on a cross-host hop. A disallowed target returns the
  blocked outcome without a request to it (`error: "robots.txt disallows this path after redirect"` same-host,
  `"robots.txt disallows this path on the final host"` cross-host), with null body/hash/validators; stored
  validators are sent only on the first request. Tests in `packages/pipeline/src/crawl.test.ts` assert the
  disallowed target URL is never requested, and `fetch/document.test.ts` covers manual mode/Location. The
  earlier committed post-fetch check (`bf40ffe`) is superseded. `apps/web/src/search/query.test.ts` updated
  the facet test for nullable effort (CR-17): silent effort stays out of the effort facet, so stated counts
  sum to at most the filtered total while the non-null status facet proves every match is covered. Full gate:
  typecheck, lint and **131 files/955 tests** PASS. Neon remains 8 migrations; live batches/queue resolution
  continue in step 8.

## D069 — 15 signed-off US Wave 1 hosts are enabled through per-host generic configs with path and wording guards (CR-17)

- Why: the human signed off **US-01 … US-15** on 2026-12-20 under the factual-fields/attribution, same-host
  and ≥1 s conditions in `docs/cr-17-us-sources.md`, after which each host needed an enable-time robots.txt and
  terms re-check and a config the generic reader can trust. Federal, state and university pages share templates
  only loosely, and unguarded extraction could attribute unrelated figures or requirements (tuition/fee/example
  amounts, household-income limits, prior-credential levels, the Louisiana National Guard sentence, index pages
  read as awards) to a scholarship. Two hosts also publish an orphan `Crawl-delay: 10`, Iowa's researched hub
  path returned 404 and had to be corrected, and three hosts have no general ToS page the human could accept.
- Consequence: `packages/pipeline/src/extract/generic/hosts/` holds 15 configs
  (`us-nsf`, `us-doe`, `us-orise`, `us-hesc`, `us-iowa`, `us-wsac`, `us-ache`, `us-losfa`, `us-mhec`, `us-idaho`,
  `us-cfwv`, `us-berkeley`, `us-uga`, `us-utk`, `us-utah`), collected in `US_HOST_CONFIGS` and routed by
  `GENERIC_HOST_CONFIGS`; the five excluded hosts stay omitted and disabled. `mask.ts` adds offset-preserving
  `maskMatches`/`maskExcludedSentences` so masking never moves an evidence snippet, and the generic extractor
  masks `sentenceExcludePatterns` before analysis and calls `classifyEffort(..., { strict: true })`, under which
  a bare application form leaves effort `null` while an explicit no-essay statement still classifies (`FORM_ONLY`
  no longer implies `no_essay`; the Edinburgh and DAAD readers are unchanged). Amount guards reject income,
  example, flat-rate, fee, eligibility-value, historical and add-on wording, handle labelled min/max ranges and
  accept zero ranges while rejecting standalone zeroes; eligibility guards handle Georgia ambiguity, breadcrumb
  text, a bare uppercase `MERIT` acronym, possessive household/family income rules and "no income limits";
  level guards mask GED/high-school/prior-degree credentials. `config.ts` adds path predicates
  (`pathMatchesPrefix`, `isDetailPath`, `isExcludedPath`, `isIndexPath`, `isDiscoverablePath`) and
  `detailPatterns`/`detailPaths`/`excludePatterns`/`indexPaths`/`indexPatterns`; `page.ts` refuses an index path
  even under a detail prefix and `discover.ts` follows index paths while dropping excluded paths.
  `sources.seed.yaml` now lists 18 approved sources (3 original + 15 US) with 2026-12-20 enable-time
  `robots_findings`/`tos_findings`; UGA and UTK adopt `rate_limit_ms: 10000`, Iowa records the corrected
  `https://educate.iowa.gov/higher-ed/financial-aid/scholarships-grants` hub, and LOSFA/Berkeley/UGA record
  `tos_url: null` where no general ToS exists. `docs/cr-17-us-sources.md` records the sign-off and re-check.
  Tests: **131 files, 953 tests** (pipeline 49 files/350); typecheck, lint and build pass (23 routes plus proxy).
  No schema or dependency change in this step.

## D068 — Crawl caps rise to 2,000 pages and sources are sharded deterministically across jobs (CR-17)

- Why: CR-17 targets 2,000 live awards from many official hosts, and the Phase 4 caps (5 levels/150 pages per
  source per run) would truncate any large catalogue or scholarship listing. A single job also cannot walk
  every host politely inside one run: each host keeps a minimum one-second delay, so pages are wall-clock
  bound. Splitting a large crawl across jobs has to be deterministic so two runs never duplicate or skip
  sources, and it must not weaken the per-host rate limit or robots checks. Raising the cap is also only
  honest if the job's timeout can accommodate it.
- Consequence: `MAX_DISCOVERY_DEPTH` is 8 and `MAX_DISCOVERY_PAGES` is 2,000 per source per run. `job/selection.ts`
  holds pure selection: `approvedSources` keeps enabled approved sources sorted by slug,
  `selectCrawlSources` applies an optional `--source` allow-list and a 1-based `--shard i/n` that keeps every
  n-th source, and `unavailableSourceSlugs` names requested slugs that are unknown, disabled or unapproved.
  `runPipelineJob` takes `sourceSlugs`, `shard`, `maxPages` and `maxDepth`, reports `sourcesSelected` and
  carries the shard in its result; the `job` command adds `--source` (repeatable), `--shard <index>/<count>`,
  `--max-pages` (1–10000) and `--max-depth` (0–20), refuses unavailable sources before opening the crawl, and
  leaves each selected source's own rate limiter and robots cache intact. `.github/workflows/cron.yml` exposes
  the same four options as `workflow_dispatch` inputs passed through `env` (never interpolated into the shell),
  and raises the pipeline timeout to 90 minutes. Sharding is by source only: a single source larger than the
  2,000-page cap still needs a raised `--max-pages` or a future page split. Tests: 130 files/934 tests (pipeline
  48 files/332). No schema or dependency change.

## D067 — Identity merges are audited, and approving a queued candidate publishes it (CR-17)

- Why: a 2,000-award catalogue cannot depend on a human resolving every near-duplicate, but an automatic merge
  must not delete a real award or hide what happened. CR-17 option B therefore splits candidates into three
  bands: a clear duplicate merges automatically, an uncertain match queues, and only a genuinely new record is
  accepted. The review queue previously resolved rows without changing the catalogue, so an "approved"
  candidate stayed unpublished and the queue could never be the growth path. Publishing an approval also has
  to be atomic: a half-written scholarship with a resolved queue row would be worse than a pending one.
- Consequence: `dedupe/dedupe.ts` requires `sameProvider` (normalised `provider_name`) for fingerprint and title
  matching, while a shared canonical URL still merges across providers. `catalogue_merges` (migration
  `0007_omniscient_spectrum.sql`) records each automatic duplicate with the published scholarship, source,
  candidate URL/title, matched URL, reason (`canonical_url|fingerprint|trigram`), similarity and `merged_at`;
  a unique `(scholarship_id, candidate_url)` index makes a re-crawl idempotent, and the row cascades with its
  scholarship while the source becomes null. `queuedCandidateSchema` stores the verified record, confidence,
  content hash, checked/fetched dates and source slug in `review_queue.payload.candidate`; the offline chain
  and the job write it. `resolveReviewItem` locks the pending row `FOR UPDATE` in one transaction: an approval
  with a candidate re-checks the canonical URL (already published → `ReviewPublishError`, row stays pending),
  allocates a slug against every scholarship including soft-deleted rows, rolls the record over at the
  approval day, writes it through `writeAcceptedScholarship`, links `review_queue.scholarship_id` and records
  the decision. Manual rows without a candidate and every reject/merge remain queue-only. `slug.ts` holds the
  shared `slugify`/`uniqueSlug` used by the chain and the queue. CLI usage and output state whether the
  catalogue changed. Tests: pipeline 47 files/325 tests, full **129 files/927 tests**; Neon holds 8 migrations,
  78 live awards, `catalogue_merges` and 0 pending rows.

## D066 — A pinned `parse5` platform and per-host generic reader extend extraction without enabling any host (CR-17)

- Why: CR-17 targets 2,000 live awards from many official hosts with different page templates; hand-written
  deterministic readers per host do not scale, and regex-only extraction risks unprovable claims. The approved
  stack had no HTML parser, so CR-17 explicitly added a pinned pure-JS parser and a config-driven reader while
  keeping the Edinburgh and DAAD readers. New hosts still need human sign-off on robots.txt/ToS findings before
  they can be enabled, so the shipped config registry must be empty.
- Consequence: `packages/pipeline/package.json` pins `parse5@8.1.1` (lockfile updated). `extract/generic/`
  contains `config.ts` (`GenericHostConfig`: hosts, aliases only to configured hosts, discover/content/title/
  summary/required selectors, detail/exclude path prefixes, provider fields, `studyCountryRules`, `dayFirst`;
  `GENERIC_HOST_CONFIGS: readonly GenericHostConfig[] = []`; `canonicalHostFor`/`configForUrl`/
  `pathMatchesPrefix`), `dom.ts` (parse5 with source locations and raw inner-HTML slicing), `selector.ts`
  (fail-closed CSS selector engine), `page.ts` (`readGenericPage` requires content/title/summary and any
  required selectors), `levels.ts` (snippet-proven levels, skips exclusions/pathway noise), `deadline.ts`
  (`dayFirst` option and status), `amount.ts` (numeric amount with attached currency and range cues; refuses
  historical/add-on/fee noise; otherwise verbatim benefit `value_text`), `eligibility.ts` (ISO country index
  claims, exclusion union via `mergeExclusions`, destination rule and merit/need wording), `infer.ts`
  (award type/recurrence), `discover.ts` (same-host detail links, exclusion/path filters, query stripping) and
  `index.ts` (`GenericHtmlExtractor`, name `generic:<id>`, evidence scope is the content region only when the
  verifier's page text contains it else fallback, silent effort `null`, requires level and value, confidence
  by signals). `extract/registry.ts` adds `isEdinburghHost`, `ExtractorRoutingOptions` (test overrides) and
  routes DAAD → Edinburgh → configured generic host → Edinburgh fallback; `RoutedExtractor` delegates
  discovery and extraction to the routed reader. Shared helpers: `normalize/dates.ts` accepts `{ dayFirst }`;
  `extract/text.ts` broadens `ABBREVIATION` (months, degrees, `U.S.`/`U.K.`) so split sentences keep such
  abbreviations, and `valueTextClaim` skips negated/refused benefit sentences; `verify/claims.ts` adds
  boundary-aware currency tokens, scaled `snippetStatesNumber` (`1.5 million`, `50 thousand`) and
  `snippetStatesText`. Tests: pipeline 47 files/316 tests, full 129 files/918 tests; nine remote-Neon suites now
  use the existing 30 s harness timeout. No schema change; no host enabled.

## D065 — The verifier and extractors accept silent effort and any stated value, while levels and a stated value stay required (CR-17)

- Why: CR-17 sets the policy for a 2,000-award catalogue: eligibility levels must still be stated, effort is
  preferred when stated but a silent page is accepted with `null` effort (D013), and any stated value counts —
  a numeric amount with a currency or verbatim non-numeric benefit text — because many official pages say
  "full tuition and fees" rather than a figure. The contracts and nullable columns landed in D064; the verifier
  and both deterministic extractors still rejected every page without an effort level or numeric amount.
- Consequence: `packages/pipeline/src/verify/claims.ts` adds `snippetStatesText(snippet, valueText)` (trimmed,
  case/whitespace-normalised containment). `verify/evidence.ts` verifies `value_text` against its snippet,
  drops a mismatched `value_text` and its evidence, and after all drops rejects a record whose `amount_min`,
  `amount_max` and `value_text` are all null (`a stated value (numeric amount or value_text) is required`).
  `eligibility.levels` remains a hard rejection and silent effort survives as null. `extract/text.ts` adds a
  narrow `VALUE_UNIT`/`VALUE_PHRASE` vocabulary (full tuition/tuition fees, stipend, living costs/allowance/
  expenses, maintenance grant/allowance/stipend, travel/research costs/allowance/grant/expenses, health/medical
  insurance, accommodation, books and supplies/materials, study materials, full scholarship/funding/ride,
  full-ride) with `statedValuePhrase` and `valueTextClaim` returning a bounded verbatim snippet and accepting a
  caller skip predicate. `extract/edinburgh/fields.ts` exposes `extractValueText` skipping historical/add-on
  (`HISTORICAL`/`SUPPLEMENT`) sentences; the Edinburgh extractor now sets `effort: effort ?? null`, uses
  `extractValueText` only when `extractAmount` is null, adds `value_text` evidence, skips only when levels or
  both amount and value text are absent, and counts the stated value as a confidence signal. `extract/daad/fields.ts`
  adds `extractValueText` over the `Value`/`What can be funded?`/`What is supported?` sections; the DAAD
  extractor likewise accepts silent effort, reads amount or else benefit text from those sections, adds
  `value_text` evidence, skips only without a level or value, and counts the value as a signal. The offline e2e
  partial fixture proves `value_text` ("full tuition fees") in an added page sentence while its unproven amount
  is still nulled and the record accepted. Tests: **119 files/858 tests**; no dependency or schema change.

## D064 — Effort may be silent, and any stated value can be numeric or text (CR-17)

- Why: CR-17 prioritises effort when a page states it but cannot pad a 2,000-award catalogue by discarding
  every page that never describes an essay; an unknown effort must remain null rather than a guessed default
  (D013). Likewise, many official pages state a benefit as words ("full tuition and fees", "stipend") rather
  than a currency figure, and dropping those awards would lose honest records. The shared schema and Postgres
  table have to accept both facts before the verifier and extractors can implement the policy.
- Consequence: `packages/schema/src/scholarship.ts` makes `effort` nullable (default `null`) and adds
  `value_text` (trimmed 1–300 characters, default `null`); `packages/schema/src/evidence.ts` adds
  `value_text` to the known evidence fields and the seed-required evidence list. `packages/db/src/schema/scholarships.ts`
  drops NOT NULL from `effort`, adds nullable `value_text`, and adds the `scholarships_value_text_length`
  check; migration `0006_curved_odin.sql` was generated and applied to Neon (7 migrations, 78 live awards).
  Pipeline `job/write.ts` and the db seed loader persist `value_text`; web detail/search/match rows carry it
  and the card, detail and OG fallbacks show it when no numeric amount is stated. A null effort renders as
  "Unknown" with zero effort pips, and the pipeline report counts unknown effort separately instead of
  indexing a null key. Policy enforcement (effort optional/preferred, levels and a stated value required)
  remains CR-17 step 3. No dependency change.

## D063 — The landing page is static on GitHub Pages and links to the Render app through the repository variable (CR-14)

- Why: the product needs a server for auth, Postgres reads, server actions and the per-request CSP
  nonce, so GitHub Pages can host only a landing page while Render runs `apps/web`. The live app origin is
  not known until the human creates the Render service, and a committed guessed URL would be a dead or
  misleading link. `NEXT_PUBLIC_SITE_URL` is already required as the GitHub repository variable for the
  scheduled alerts job and must be the app's `https` origin, so the landing-page workflow can inject that
  one source of truth at publish time and fail when it is absent. CR-14 was written when D055 was the last
  ADR; CR-15 and CR-16 filled D056–D062, so this ADR takes the next free number.
- Consequence: `site/` holds one `index.html`, one `styles.css`, a copy of the existing
  `apps/web/app/icon.svg` and a meta CSP (`default-src 'none'; style-src 'self'; img-src 'self';
  base-uri 'none'; form-action 'none'`) with no JavaScript, no inline styling and no runtime requests; the
  call-to-action href is the sentinel `__LIVE_APP_URL__`. `scripts/pages-site.mjs` validates
  `NEXT_PUBLIC_SITE_URL` as an HTTPS origin and replaces exactly one sentinel, and
  `.github/workflows/pages.yml` runs it before `actions/upload-pages-artifact@v3` uploads `site/` and
  `actions/deploy-pages@v4` deploys on pushes to `main` touching the site, script or workflow and on
  `workflow_dispatch`, with `pages: write`, `id-token: write` and the `github-pages` environment. The human
  still has to enable Pages with Source: GitHub Actions and create the Render service; no `render.yaml` is
  committed because the documented dashboard fields cover Node 22, the build/start commands and the
  environment variables. `docs/deployment.md` gains the Render steps, the Pages setup and their limits,
  `README.md` points to the deployment shape, and `tests/pages-site.test.ts` proves the static-file layout,
  CSP/no-JS rules, origin validation, placeholder replacement and the workflow's upload path. The human then
  created the Render service with `DATABASE_URL`, `BETTER_AUTH_SECRET` and an https `NEXT_PUBLIC_SITE_URL`,
  added the repository secret `DATABASE_URL` and variable `NEXT_PUBLIC_SITE_URL` (plus optional mail secrets),
  and enabled Pages, which unblocked the real fetches described next. No dependency, schema or product-code
  change. Both URLs were fetched after the release merge: the Pages workflow
  published the landing page with the Render origin injected, and the app answered on the `v1.1.0` branch code
  (CR-16 onboarding fields present) once Render's 2026-12-18 free-tier incident was resolved.

## D062 — Mail is runtime configuration only, and the guide states both-or-neither explicitly (CR-16)

- Why: CR-16's mail item is config only: the mailer already switches transport when credentials exist, so
  adding code would duplicate behaviour and tests already cover `selectMailer`. What was missing was honest,
  actionable documentation — `.env.example` still said "Phase 2+ integrations. Leave blank for now." and the
  guide mentioned the Resend pair without a setup path, log format, retry semantics or the fact that the same
  pair must exist in the web host and in GitHub secrets for the alerts cron. Real delivery cannot be proved
  without the human supplying a Resend account, so the task's deliverable is the documentation and the
  recorded blocker.
- Consequence: `.env.example` describes `RESEND_API_KEY` + `MAIL_FROM` as optional and both-or-neither
  (`MAIL_FROM` verified in Resend), says the console transport logs a redacted line and never claims an email,
  and notes both places to configure the pair. `docs/deployment.md` gains a **Mail (optional)** section
  covering Resend account/verified sender/key, the runtime selection (`selectMailer` trims values and chooses
  Resend only when both are non-blank), console log format `[mail:console] to=<redacted> subject=…` without body
  (a console-processed row is marked sent only after the log line is written), restart-not-rebuild semantics, and
  failure handling
  (`Resend answered <status>` throws, digest pending row deleted for retry, reminder stays `scheduled`). The
  known deployment limits say transport is runtime-selected, used only for reminders/digests, and still lacks
  bounce/unsubscribe/attempt tracking; email verification and password reset remain unwired. No source, schema
  or dependency change; 118 files/830 tests still pass after the docs edit. STATUS records the human blocker for
  real Resend credentials in Render and GitHub secrets.

## D061 — A root workspace override pins the legacy transitive esbuild to a patched release (CR-16)

- Why: `pnpm audit --prod` reported one moderate advisory, GHSA-67mh-4wv8-2f99 (`esbuild <=0.24.2`), reached
  through `better-auth > drizzle-kit > @esbuild-kit/esm-loader > @esbuild-kit/core-utils`, which declares
  `esbuild ~0.18.20`. Drizzle-kit already runs its own code on `esbuild@^0.25.4`, so the vulnerable copy only
  exists for that legacy loader; CR-16 approved overriding it to a patched release and proving the toolchain
  rather than leaving an accepted audit finding. pnpm 11 no longer reads the `pnpm` field in `package.json`,
  so the first attempt there was ignored with a warning.
- Consequence: `pnpm-workspace.yaml` carries `overrides: { "@esbuild-kit/core-utils>esbuild": "0.25.12" }`
  (the patched version already present in the lockfile), and the lockfile records the override and drops every
  `@esbuild/*@0.18.20` snapshot; no unrelated package changed and `drizzle-kit@0.31.11` did not need a bump.
  `pnpm why esbuild -r` now lists only `0.25.12` (drizzle-kit and core-utils) and `0.28.2` (root devDependency,
  tsx, vite), and `pnpm audit --prod` reports no known vulnerabilities. `pnpm install --frozen-lockfile` passes
  and `pnpm db:generate` still runs under the override ("No schema changes, nothing to migrate"), proving the
  legacy esm-loader path and the CLI toolchain work. Full gate: typecheck, lint, contrast (4), 118 files/830
  tests, build (23 routes + proxy), 78/78 Playwright, Lighthouse `/` 0.97 and detail 1.0 (empty assertion log).
  No application source or schema change; `@esbuild-kit/*` remains deprecated upstream and should be re-checked
  when drizzle-kit/better-auth upgrade.

## D060 — Institutions and the languages you study in are profile answers and soft matcher criteria; tags stay unknown (CR-16)

- Why: CR-16's approved matcher item asked to wire the award fields the live data leaves mostly silent. The
  profile had no place to say which institutions the applicant attends or which languages they study in, so
  those award fields could only ever read `unknown`; and the approved wording is explicit that "languages you
  study in" means the language of instruction, not language test scores, which no award states as a requirement.
  `tags_required`/`tags_any` has no applicant-side tag concept to compare against, so inventing one would be a
  guess; it stays `unknown`. Pipeline capture only needed to be confirmed honest: the DAAD reader already
  records disciplines, institutions and language solely from sentences that state them, each with verbatim
  evidence, and Edinburgh pages state no broad discipline or language of instruction.
- Consequence: `packages/schema/src/enums.ts` adds `STUDY_LANGUAGES` (12 ISO 639-1 codes: `ar`, `de`, `en`,
  `es`, `fr`, `it`, `ja`, `ko`, `nl`, `pt`, `ru`, `zh`) and `StudyLanguage`. `packages/schema/src/profile.ts`
  adds `institutions` (max 50 trimmed strings of 1–160 characters) and `studyLanguages` (enum codes, max 50) to
  `profileInputSchema`, and nullable stored columns `institutions`/`studyLanguages` to `profileSchema`;
  `packages/db/src/schema/profiles.ts` adds `institutions text[]` and `study_languages text[]` (migration
  `0005_fluffy_skreet.sql`). The onboarding form gains `InstitutionListField` (one institution per line) and
  `LanguagePicker` (checkboxes labelled "Languages you study in", stating that language test scores are
  separate) in the "What you want to study" section; both are optional and empty means unknown. The form
  conversion (`profile/form.ts`) splits institutions on newlines, trims and drops blanks, and validates languages
  through the same schema the server action re-runs; `profile/options.ts` supplies the 12 `LANGUAGE_OPTIONS`
  from `LANGUAGE_LABELS` in `search/labels.ts`, and `languageName` canonicalises a code or plain name
  (`en`/`English`) for display. `MATCH_WEIGHTS` in `match/evaluate.ts` now totals 100 across ten criteria:
  hard `level 20`, `citizenship 20`, `residency 10`, `gpa 10`, `age 5`; soft `studyCountry 10`, `discipline 10`,
  `institution 5`, `language 5`, `need 5`. `institutionCheck` compares names case-insensitively; `languageCheck`
  compares codes through `languageName` so `"en"` matches `"English"`. Both are soft — a stated mismatch only
  lowers the score — and either side silent stays `unknown`; `isMatchProfileBlank` treats a non-empty
  institutions or studyLanguages list as an answer. `match/query.ts` maps the two eligibility columns to
  camelCase for the ranker. Tests: 16 new cases (schema profile input/stored, form conversions and errors,
  labels/options, profile form and action/query round-trip, matcher evaluate/rank/summary/query). Full gate:
  typecheck, lint, contrast (4), 118 files/830 tests, build (23 routes + proxy), 78/78 Playwright, Lighthouse
  `/` 0.97 and detail 1.0, Neon migration applied with 6 migrations and no test rows. No dependency change.

## D059 — Rate-limit counters live in Postgres behind one atomic upsert and fail closed when the store is down (CR-16)

- Why: P4-T05 kept fixed-window counters in one process's memory, so a restart, a second instance or a load balancer
  reset or split every budget. The plan needs the limits to hold across instances without adding Redis or another
  dependency, and a budget the service cannot check must not silently become unlimited.
- Consequence: `packages/db/src/schema/rate-limits.ts` defines `rate_limits(scope, bucket, count, reset_at)` with
  composite primary key `(scope, bucket)` and an index on `reset_at`; migration `0004_outstanding_power_pack.sql`
  creates it. `FixedWindowLimiter(scope, limit, windowMs).check(db, bucket, now)` in
  `apps/web/src/http/rate-limit.ts` spends one hit with a single `INSERT ... ON CONFLICT (scope, bucket) DO UPDATE`
  that increments a live window or starts an expired one and returns `count` and `reset_at`; timestamps are sent
  as ISO strings cast `::timestamptz` because postgres-js rejects `Date` parameters in a raw `execute`.
  `limitDecision` is the pure allowed/remaining/retry arithmetic. `limiters.ts` configures the shared budgets
  (API 120/min per account, server actions 60/min per account, auth POSTs 30/min per client address) through
  `checkSharedLimit` and `actionBudget`; the API guard, auth route, profile action, saved-filter actions and
  reminder action await them. Store failures log only the error name and fail closed: the API and auth route answer
  500 `LIMIT_UNAVAILABLE`, and server actions return their existing "try again" message without writing. The auth
  client key still comes from `X-Forwarded-For`/`X-Real-IP` with a shared `local` fallback. Expired rows are
  overwritten on the next hit for their bucket; unused rows stay in the table until a cleanup removes them, and
  `cleanup-e2e.mjs` clears the table with its test users. Tests: 2 pure `limitDecision` cases and 4 Neon cases
  (budget and reset, independent buckets/scopes, shared budget across two database connections, 12 concurrent
  requests yielding exactly 5 allowed); profile action tests cover the over-budget and unavailable paths with a
  fake database; authorization suites clear their `rate_limits` rows. No dependency change.

## D058 — Every user-owned row cascades from `"user"`, and an orphan insert is refused by the database (CR-16)

- Why: `profiles`, `applications`, `saved_filters`, `reminders`, `notifications` and `saved_scholarships`
  stored `user_id` as plain text with no foreign key, so deleting an account left its profile, tracker and
  alerts behind. The dev database already held four such orphans (one profile, three `test-reminders-*`
  applications, plus one reminder that cascaded from an application), and the e2e cleanup had to delete every
  user-owned table by hand. The database should enforce the ownership every query already assumes.
- Consequence: `packages/db/src/schema/profiles.ts` adds `.references(() => user.id, { onDelete: "cascade" })`
  to the `user_id` columns of those six tables; migration `0003_dapper_switch.sql` adds the six constraints.
  The orphan rows were deleted first (then the migration applied), leaving 0 orphans and 77 live awards.
  Tests that write synthetic `user_id` values (`profile/query`, `applications/query`,
  `applications/tracker-query`, `applications/authorization`, `alerts/reminders`, `filters/query`,
  `filters/authorization`) now insert `"user"` rows and clean up by deleting the user, relying on the cascade.
  `packages/db/src/user-cascade.test.ts` proves a profile insert for a missing account fails with Postgres
  `23503` and deleting a user clears profile, saved scholarship, application (tasks, notes, reminders),
  saved filter, digest and notification rows. `packages/db/scripts/cleanup-e2e.mjs` only deletes users now.
  `apps/web/src/match/query.test.ts` counts only live awards joined to eligibility, because the pipeline's
  rollover test briefly inserts a synthetic award without an eligibility row in parallel. No dependency change.

## D057 — A deterministic DAAD extractor reads the approved database detail pages, routes by host, and leaves silent fields null (CR-15)

- Why: after the Edinburgh reload the catalogue held 56 awards (22 seed + 34 Edinburgh) against the 60 target,
  and the scheduled job had only an Edinburgh reader plus `MockExtractor` for the offline chain. The DAAD
  scholarship database was already an approved source (`www2.daad.de`, 2026-12-07) and its entry page exposes a
  public JS bundle listing every award, so a second deterministic reader could grow the catalogue inside the same
  host approval without a dependency or schema change. One registry source is one host, so the job had to choose
  the reader by URL rather than by adding a source-specific column. Reading these pages also required shared
  sentence/snippet helpers instead of duplicating the Edinburgh ones.
- Consequence: `packages/pipeline/src/extract/text.ts` holds the shared 30-word/380-character snippet bound,
  `splitSentences`, `clip`, `snippetAt` and `snippetFor` (Edinburgh re-exports them). `normalize/effort.ts`
  extends the essay pattern to "comprehensive/detailed statement about/of/on" and "statement of reasons", and
  `verify/claims.ts` accepts the word `euro`/`euros` for EUR alongside `€` and `EUR`. `extract/daad/page.ts`
  recognises a detail page by an h2 ending `• DAAD` and requires an `Objective` section; `titleRaw` keeps literal
  entities for verbatim snippets while display fields are decoded, and bodiless headings are dropped.
  `extract/daad/discover.ts` follows only the entry page's `scholarships.js` bundle on `www2.daad.de` (query and
  hash stripped), parses the `var scholarships = TAFFY([...])` array without executing it, keeps entries with
  `isDaad === "1"`, and emits the canonical `?detail=<sapProgid>` URLs (59 on the observed corpus).
  `extract/daad/fields.ts` classifies effort only from application sections (`application documents|application
  procedure|application requirements|submitting an application`); levels only from the title and description
  sections, choosing the sentence naming the most levels and requiring the bounded snippet itself to state each
  level; an amount only from the `Value` section with exactly one monthly cue and one currency token before the
  next benefit boundary (thousands separators accepted, EUR); a language only from language sections (the
  standard "language of instruction … German … English, or German and English" sentence → `de`+`en`, or the
  "For (study) courses in German/English" anchor); award type and recurrence from title/text. Deadlines stay
  null because the detail pages state none. `extract/daad/catalog.ts` maps explicit field terms to ISCED-F broad
  names, treats universal phrases ("all academic disciplines", "any field of study") as unknown, and claims
  institutions only from "The selected … are …" sentences or `<strong>` blocks introduced by "selected …
  universit…". `extract/daad/index.ts` returns no candidate when effort or level is missing, attaches a verbatim
  evidence snippet to every non-null claim (levels, amount, currency, language, disciplines, institutions), and
  scores confidence 0.75/0.65/0.55 by signal count before the 60/40 verifier. `extract/registry.ts` routes by
  host (`isDaadHost`, `extractorForUrl`, `RoutedExtractor`) and `commands/job.ts` uses it; `src/index.ts` exports
  the new APIs. Tests: 27 new (8 text, 2 claims, 14 DAAD across `daad.test.ts` and `discover.test.ts`, 3
  registry), pipeline 37 files/243 tests, full suite 116 files/808 tests (baseline 111/777). Live DAAD job
  (2026-12-16): 152 Edinburgh pages (151 parsed, 1 dead AHRC 404) + 60 DAAD documents = 212 crawled; 69
  candidates total, 21 DAAD accepted, 0 rejected, 6 DAAD review items;
  the 6 pending rows were resolved by `review resolve --actor cr-15` (5 approved as distinct awards, 1 merged as
  the DAAD EPOS duplicate of the seed row), leaving `review list --status pending` empty. The live catalogue is
  77 awards (22 seed `source_id IS NULL` + 34 Edinburgh + 21 DAAD). Caveats: the script answers 304 on a rerun so
  discovery is skipped until its `source_documents` row is removed, and resolved review decisions are not
  consulted by dedupe, so a later script change re-queues the same five distinct near-duplicates until handled.
  No schema or dependency change.

## D056 — Title similarity ignores generic award words, and the review band takes the stronger of word and trigram agreement (CR-15)

- Why: the title-plus-provider trigram score put 11 distinct Edinburgh awards in the review band (0.569–0.603)
  because "scholarship", "postgraduate", "edinburgh" and "University of Edinburgh" dominated it — The Garden
  Scholarship against The Glenmore Postgraduate Scholarship, Minto against GREAT Scholarships 2027, LLM European
  Law against LLM Comparative Private Law. The queue should hold genuine near-duplicates, not awards that merely
  share the vocabulary of their kind.
- Consequence: `packages/pipeline/src/dedupe/dedupe.ts` removes a fixed list of generic award words (a, an, the,
  and, of, for, in, on, or, at, to, with, award(s), scholarship(s), funding, student(s), postgraduate(s),
  undergraduate, university/universities, edinburgh) and no longer puts the provider name into the title
  comparison. Canonical URL and the title|provider|country fingerprint checks are unchanged. A candidate is a
  duplicate at full-title trigram ≥ 0.9; the review band uses the stronger of the sorted distinctive-word trigram
  and the distinctive-word Jaccard at ≥ 0.55, so a one-word change inside a long title ("Zz Job Test Worldwide"
  against "… Global") still reaches review while the false pairs now score at most 0.27 and true near-duplicates
  (a changed year, one word of a shared name) stay at 0.57 or above. The offline e2e fixture's near-duplicate is
  now "Example Global Scholarship 2028" (D021). The decision changes no schema and no dependency.

## D055 — The browser gate runs Chromium and WebKit, a secure request decides `upgrade-insecure-requests`, and a fresh clone proves itself without a database

- Why: every browser check so far ran only on Chromium, so nothing proved the product on the engine Safari ships.
  Adding WebKit exposed a real defect rather than a test artefact: `upgrade-insecure-requests` was tied to
  `NODE_ENV=production`, and `next start` is production on a plain HTTP server, so WebKit rewrote every
  stylesheet, font and script request to `https://localhost:3000`, failed them, and rendered an unstyled page
  (Chromium exempts a trustworthy origin, WebKit does not). A deployment behind a TLS proxy needs the directive;
  a local production build does not. The plan also asks for a fresh-clone proof, and the only honest way to show
  a clone works is to build it from committed files with no database and no secrets.
- Consequence: `playwright.config.ts` keeps `chromium` and adds `webkit` (`Desktop Safari`), and `.github/workflows/ci.yml`
  installs both browsers (`playwright install --with-deps chromium webkit`) so the job runs the suite 39 times per
  engine. `contentSecurityPolicy(nonce, secureRequest)` adds `upgrade-insecure-requests` only when the request
  arrived over HTTPS, decided by `isSecureRequest(url.protocol, x-forwarded-proto)`; the local suite now asserts
  the directive is **absent** on plain HTTP and **present** when `x-forwarded-proto: https` is sent, so both
  branches are proven. Two specs needed engine-aware wording: the skip-link test proves document order on WebKit
  (Safari keeps "Tab highlights links" off) and focus on Chromium, and the sign-in outage test retries the whole
  interaction because WebKit hydrates the controlled form later and a pre-hydration fill is wiped by the first
  re-render. The onboarding address carries a random suffix as well as the clock, so the two projects cannot sign
  up the same account in one tick. `scripts/fresh-clone.mjs` (`pnpm check:fresh-clone`) clones the current branch
  into a temp directory, strips `DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, `BETTER_AUTH_SECRET`, `HSTS_PRELOAD` and
  the mail pair from its environment, then runs install → typecheck → lint → test → build; the database suites
  skip honestly (98 files/719 tests pass, 13 files/58 tests skip) and the build never needs a database. It keeps
  the clone on failure and removes it on success. No dependency or schema change. Follow-up `v1.0.1`: that
  gate's first push-to-main run failed one WebKit copy of the account journey because a hard `page.goto` started
  while the app's own `router.refresh()` was still in flight, so `e2e/auth.spec.ts` now waits for the network to
  settle and retries only that "interrupted by another navigation" error; three consecutive WebKit runs and the
  full 78/78 then passed.

## D054 — HSTS preload is an explicit opt-in, the deployment check is a plain script, and the guide names no host

- Why: `Strict-Transport-Security: …; preload` was sent by every response, including a local HTTP server, and a
  preload submission is effectively irreversible once browsers distribute it — so a domain that was not
  permanently HTTPS could be locked into HTTPS mistakes it cannot recall. Separately, the values a deployment
  must supply (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`, the mail pair) were only described
  in prose, and a missing secret fails silently by signing everyone out on each restart. A deployment guide also
  had to avoid two traps: guessing a hosting vendor the human never chose, and adding a runtime dependency for a
  check that is one function.
- Consequence: `scripts/deployment-rules.mjs` is plain JavaScript with JSDoc types, shared by
  `apps/web/next.config.ts` (which now sends `hstsValue(process.env)`) and `scripts/deploy-check.mjs`
  (`pnpm deploy:check`). `hstsPreloadEnabled` returns true only for `HSTS_PRELOAD=true` **and** an `https`
  `NEXT_PUBLIC_SITE_URL`, so the header keeps `max-age=63072000; includeSubDomains` otherwise; both branches
  were proved on a real build (local build omitted `preload`, an `HSTS_PRELOAD=true` build with an `https`
  origin sent it). `deploymentProblems` reports a missing or non-postgres `DATABASE_URL`, a missing or short
  `BETTER_AUTH_SECRET`, a missing, malformed, path-bearing or non-HTTPS origin, a non-boolean `HSTS_PRELOAD`, a
  preload opt-in that cannot take effect, and a half-set `RESEND_API_KEY`/`MAIL_FROM` pair — never a value.
  The check reads the process environment only, so a local `.env` is not consulted; the guide says so and shows
  the exported-values form. `HSTS_PRELOAD` is documented in `.env.example` with the "permanently HTTPS" gate, and
  is read at build time like `NEXT_PUBLIC_SITE_URL`, so changing it needs a rebuild. `docs/deployment.md` covers
  requirements, the variable table, the build/run sequence, the cron secrets and variables, headers and rendering,
  health checks, and the known single-instance limits (in-process rate limits, no email verification or reset, no
  `user_id` foreign keys, console mail, 50-row reminder batch); it deliberately names no hosting vendor. `README`
  now shows the current phase, links the guide, and lists the real command set. No dependency or schema change.

## D053 — A deterministic same-host Edinburgh extractor grows the catalogue, and every skipped page is skipped for a stated reason

- Why: the scheduled job was honest but empty — it crawled the three approved entry pages and recorded zero
  candidates, because `MockExtractor([])` only ever proved wiring (CR-5, D052). The catalogue stood at 22 against
  the 60 target (CR-10). Growing it needed a real extractor, and the approved Edinburgh funding subsite was the
  likeliest host to work: it is already approved, robots.txt allows it, and its award pages state amounts and
  deadlines. The rules that keep the seed honest (D004, D012, D013) had to hold at the extractor boundary too, so
  a page that does not state a fact must leave it null or be dropped, never guessed. A library HTML parser would
  have been a new dependency and a CR; the Drupal pages are regular enough that a small reader is enough.
- Consequence: `packages/pipeline/src/extract/edinburgh/` is the second `Extractor`.
  `page.ts` recognises a detail page by exactly one `<main>`, an `<h1>`, a lead paragraph and an `Eligibility`
  heading — a category or school listing carries the heading and lead but no eligibility section — clips title
  and lead to the 300-character contract, splits sentences without breaking `11.00am`, and bounds each evidence
  snippet to 30 words/380 characters. `fields.ts` reads amounts, deadline and status, levels, countries, study
  country, merit/need, award type and recurrence with these refusals: an amount sentence that says "to be
  confirmed", a past-year "this was", a top-up or "will also be awarded" supplement leaves the amount null; a
  deadline needs a deadline/closing sentence, two distinct dates leave it null while the stated dates decide
  status, and a single future date outranks "has now passed" for another school; a level is claimed only from
  the sentence naming the most levels and only for levels the bounded snippet itself contains, after skipping
  related links, widening-access text, prior-degree exclusions, undergraduate qualification clauses, pathway
  wording and document lists, with "postgraduate" counted only before a course noun and "research degree" no
  longer read as doctoral. A page that states no effort level (D013) or no level is skipped, not filled.
  `discover.ts` follows only links inside `<main>`, normalises `www.ed.ac.uk` to `registryservices.ed.ac.uk` (its
  301 target), accepts only `/student-funding/` and `/scholarships-and-student-funding/` paths, and drops files,
  fragments, mail and off-site links. `index.ts` is the `Extractor` with its own 0.55/0.65/0.75 confidence, which
  still enters the 60/40 verifier (D019). `crawl.ts` takes a shared rate limiter `wait` and an optional
  `robotsFor(url)`, re-checks robots on the redirect host, discards a disallowed body and exposes `finalUrl`.
  `job/run.ts` crawls breadth-first with one limiter and one robots cache per origin, keys `source_documents` by
  `(source_id, url_hash)`, and caps discovery at five levels/150 pages per source per run. `sources.seed.yaml`
  records `registryservices.ed.ac.uk` with its 2026-12-15 findings (same Drupal robots.txt, same terms, the 301
  explained), and `commands/job.ts` constructs `EdinburghExtractor`. Live run (2026-12-14): 152 crawled, 151
  parsed, 1 dead link (AHRC 404), 39 candidates, 25 accepted, 3 duplicates, 11 pending near-duplicate review
  items, 0 rejected, 9 cycles, and the catalogue is 47 live awards (22 seed `source_id IS NULL` + 25 Edinburgh)
  with the seed's passed deadline rolled over. A corrected extractor cannot re-insert an existing URL, so the
  two earlier runs' Edinburgh rows, events, review items and crawl state were deleted before republishing. No
  dependency or schema change.

## D052 — The daily job persists pipeline facts, and the alerts run uses the same mail path

- Why: the pipeline's crawl, verification, dedupe and rollover stages proved their wiring offline, but nothing
  wrote them to Postgres and nothing scheduled reminders or digests. A cron that claimed to run the pipeline
  while leaving crawl state on a runner's disk, or that duplicated a review item or a cycle on each run, would
  be worse than no cron. The alerts job also has two kinds of promise: an unscoped due-reminder sweep that
  must not be narrowed to one account, and a weekly digest whose period must chain from the last *sent*
  digest rather than from a fixed weekday. And the workflow has to be able to run with the secrets the
  deployment actually holds, without pretending a console log is an email.
- Consequence: `.github/workflows/cron.yml` runs daily at `17 5 * * *` and on `workflow_dispatch`, serialised
  by one concurrency group. Its `pipeline` job runs `pnpm --filter @bursary/pipeline start job --json` after
  `pnpm build:packages` with `secrets.DATABASE_URL`; its `alerts` job runs `pnpm job:alerts` with the same
  database secret, `vars.NEXT_PUBLIC_SITE_URL` and the optional `secrets.RESEND_API_KEY` / `MAIL_FROM` (absent,
  `selectMailer()` keeps the console transport). `packages/pipeline/src/job/*` upserts the YAML registry into
  `sources`; reads and writes crawl validators in `source_documents` keyed by `(source_id, url_hash)` where
  `url_hash = sha256Hex(url)`, so `crawlSource` takes `previousState` (and an optional `statePath`) from the
  database instead of the local JSON file; keeps the last known hash, validators and fetch date when a fetch
  fails; and records the raw body on the crawl outcome for the extractor. `runEndToEnd` now returns each
  candidate's verification `event` and, for an accepted candidate, the verified record with its rolled-over
  status and `last_verified_at` defaulting to the page's fetch day. The job writes an accepted scholarship
  whole (row, eligibility, evidence with the document's `content_hash`, cycles via
  `onConflictDoNothing`), writes one `verification_events` row per candidate plus an `unreachable` event for a
  failed or skipped crawl, queues a review item only when no `pending` row with the same reason, source and
  `payload->>'candidate_url'` exists, and finally runs `rolloverCatalogue` over every non-deleted award
  (status update plus idempotent cycles, never rewriting `next_deadline`). The `job` command accepts
  `--today <YYYY-MM-DD>` and `--json`, opens the database under `DATABASE_URL`, prints only the error name on
  failure, and still uses `MockExtractor([])` (CR-5): a real run honestly records three documents and zero
  candidates. On the web side `src/jobs/digest-due.ts` is pure (`weekly` only, never due within seven days or
  from an unreadable date), `deliverDigests` joins enabled filters to their account, reads the last sent
  period with `DISTINCT ON (saved_filter_id)`, isolates a failing filter (logging only the error name), and
  relies on `sendDigest` deleting a pending row on transport failure so the next daily run retries it;
  `runAlertsJob` runs the unscoped `deliverDueReminders` first. `apps/web/scripts/alerts-job.mjs` bundles the
  entry with the root esbuild devDependency into git-ignored `apps/web/.jobs/alerts.mjs`, keeping packages
  external. No dependency or schema change.

## D051 — A nonce CSP from proxy.ts, same-origin mutations, bounded bodies and in-process budgets

- Why: the inline theme script and Next's own bootstrap scripts are inline, so a policy without a nonce or
  hash would either block the product or fall back to `'unsafe-inline'`. The JSON API trusted any caller the
  browser's SameSite cookie admitted and parsed any body size, and a signed-in account had no ceiling on
  writes. The theme script also needed a policy that survives every document, not just the shell. Blocking
  `Function("")` turned out to expose a third problem: Zod probes it to decide whether it may compile schemas,
  and Chrome reports the blocked probe as an eval violation even though Zod safely falls back, which dropped
  Lighthouse best practices from 1.0 to 0.96.
- Consequence: `apps/web/proxy.ts` (Next 16's middleware entry) issues a fresh 32-character nonce per document
  request, writes it to `x-nonce` and to a request `content-security-policy` header, and returns the same
  policy on the response. The policy is `default-src 'self'`; scripts `'self' 'nonce-…' 'strict-dynamic'`;
  styles `'self' 'unsafe-inline'` (Next and React write style attributes, so this is the one deliberate
  relaxation); images `'self' data: blob:`; fonts and connections `'self'`; `object-src 'none'`; `base-uri
  'none'`; `form-action 'self'`; `frame-ancestors 'none'`; and `upgrade-insecure-requests` only when
  `NODE_ENV=production` so a local HTTP server still works _(the directive's condition is now the request's
  own protocol rather than `NODE_ENV`, because WebKit upgrades every subresource on an HTTP server: see D055)_. The matcher skips `_next/static`, `_next/image`,
  `favicon.ico`, `robots.txt`, `sitemap.xml`, `icon.svg` and the OG card, which are assets or images rather
  than documents. `app/layout.tsx` reads `headers()` and stamps the nonce on the theme script; Next reads the
  same request header for its bootstrap scripts. That read makes every HTML route dynamic, including
  `/_not-found`, which is accepted as the cost of a nonce. `next.config.ts` sends `X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a closed
  `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin` and a two-year HSTS on every route.
  `src/http/guard.ts` runs session → origin → budget for every mutating applications and tracker child route:
  401, 403 for a missing or foreign `Origin`, 429 with `Retry-After`; `src/http/body.ts` refuses a body over
  16 KiB with 413 before parsing; `src/http/rate-limit.ts` is a fixed-window map with key pruning (120/min per
  account on the API, 60/min on server actions, 30/min per address on auth POSTs). Zod's JIT is disabled in
  `packages/schema/src/zod.ts`, which every schema module imports, so the probe never runs. No dependency or
  schema change; the single moderate `esbuild` advisory through `better-auth > drizzle-kit` is recorded as an
  accepted development-server risk because an override needs a CR. The limits are per process and need a
  shared store before a multi-instance deployment.

## D050 — Route-level states are product surfaces, a loading boundary never covers a 404, and skeletons are silent

- Why: a product that leaves Next's default error page, a blank wait or an empty string where a failure belongs
  looks broken and hides whether anything was changed. The 404 for a missing slug and the 404 for an unknown path
  must be the same answer, and a streamed loading fallback commits the HTTP status before the page runs, so a
  parent loading boundary over `/s/[slug]` turned a real 404 into a 200. A skeleton that pulses is motion the
  reader did not ask for, and one that carries `id="main"` collides with the real page for the moment both are
  in the document.
- Consequence: `app/not-found.tsx` renders the 404 with `noindex` and links to the catalogue and matches;
  `app/error.tsx` is a client boundary inside the root layout that focuses its heading, offers retry and home,
  and logs only `error.name` and `error.digest`; `app/global-error.tsx` supplies its own document and repeats
  the audited light colours because the theme script never ran. `src/ui/loading.tsx` holds `LoadingPage`,
  `SkeletonBlock` and `SkeletonCard`: static (no `animate-*` or transitions, so the motion audit accepts them),
  one `sr-only` `role="status"`, an `sr-only` `h1` and a `main` landmark without `id="main"`, with all
  decoration `aria-hidden`. Loading boundaries live beside the six data-bearing routes; the catalogue moved to
  `app/(discover)/` so its boundary cannot wrap `/s/[slug]`, and neither the root nor the detail route has one.
  `/matches`, `/tracker`, `/filters` and `/onboarding` share `src/ui/notice.tsx` for outages and empty states.
  The sign-in form catches a rejected auth request (`.catch(() => null)`), says the server could not be
  reached, marks the form `aria-busy` and re-enables the button. No dependency or schema change.

## D049 — The sitemap lists live rows with verified dates only, `/` canonicalises filtered URLs, and a missing OG card is a 404

- Why: discovery should lead crawlers only to addresses that actually render, with change dates the
  provider page can prove; a soft-deleted record or an invented `lastModified` would be a false claim. Filters
  live in the query string, so every permutation is the same catalogue page and should canonicalise to one
  address rather than compete with it. And a card that answers 200 for a slug the page calls 404 tells social
  crawlers an award exists when it does not. Caching the card was an open item until this missing-slug
  behaviour was decided, because a cached fallback would have locked a placeholder to the slug.
- Consequence: `src/seo/sitemap.ts` is pure and lists `/` at priority 1 plus each non-deleted slug at 0.8,
  sorted by slug, with `lastModified` from `last_verified_at` only when it parses; the index takes the newest
  verification date. `src/seo/query.ts` selects the live rows, `app/sitemap.ts` is `force-dynamic` so a
  pipeline write needs no rebuild and a database failure answers 500 rather than a shorter list, and
  `next.config.ts` sets `Cache-Control: public, max-age=0, s-maxage=3600, stale-while-revalidate=86400` on
  `/sitemap.xml`. `src/seo/robots.ts` allows `/`, disallows `/api/`, `/onboarding`, `/matches`, `/tracker`,
  `/filters` and `/sign-in`, and names the sitemap; `app/robots.ts` is static because the rules are fixed and
  the origin comes from `siteUrl()` at build. The catalogue metadata adds `alternates.canonical: "/"` and
  website Open Graph/Twitter tags, so `/…?level=pg` canonicalises to the unfiltered index. The OG route calls
  `notFound()` when the loader returns `null` (outside the catch, so the control-flow error is not mistaken
  for a database failure), keeps the branded fallback only for an actual read failure, and sets
  `OG_CACHE_CONTROL` (`public, max-age=0, s-maxage=86400, stale-while-revalidate=604800`) on the successful
  `ImageResponse`, so a 404 carries no image cache header. Both cache headers depend on a CDN to act; Next's
  own response is computed on a miss. No dependency or schema change.

## D048 — Independent reads start together, the digest line is bounded, and the performance budgets are errors

- Why: several pages waited on a chain of database round-trips that did not depend on one another, so latency
  scaled with the number of statements rather than with their work; a Neon round-trip is the dominant cost at
  this catalogue size. `/filters` also loaded every weekly digest ever sent for its filters to display one
  line per filter, so the read grew with time rather than with the page. And a budget that only warns cannot
  fail a build: the measured headroom should become a gate once the surfaces are complete.
- Consequence: `searchScholarships` starts the total, the six self-excluded facet counts and the page in one
  `Promise.all` (eight concurrent statements against a pool of 10). `loadScholarshipDetail` left-joins
  `scholarship_eligibility` into the record query and reads the evidence quotes through the slug in parallel,
  so the detail loader is one database latency. `app/s/[slug]/page.tsx` and the intercepted drawer attach a
  catch to `loadDetailApplicationState` and start it before awaiting the detail; both error branches await it,
  so a rejection is never unhandled. `/matches` settles `loadProfile` and `loadMatchCandidates` together while
  keeping the profile-unavailable, blank-profile and catalogue-unavailable states distinct. `/filters` fetches
  its list and digest lines together, and `latestDigests` uses `DISTINCT ON (saved_filter_id)` with
  `sent_at IS NOT NULL`, so a pending row cannot hide the last sent one and the result is one row per filter.
  `lighthouserc.cjs` makes performance (0.9), LCP (2.5 s), TBT (200 ms) and CLS (0.1) errors, not warnings.
  Latency assertions cover the detail loader (< 1500 ms over 5 runs), match candidates (< 1500 ms over 3),
  the detail page's owned row (< 1000 ms over 5) and a tracker board with children (< 1500 ms over 3), each
  with a 30 s harness timeout because the database is remote. The session lookup still precedes the owned-row
  query, and the catalogue expansion points (ranker, boards, candidate query) remain to be re-measured as the
  dataset grows. No dependency or schema change.

## D047 — Native dialogs name their surface, and the reduced-motion proof reads the browser's computed style

- Why: the four native dialogs had one shared entrance and no way to tell a palette from a drawer, and a CSS
  unit test can only prove that the stylesheet says what it says. A reader who asked for less motion deserves
  no entrance animation at all rather than a shortened one, and the only evidence for that is what the browser
  actually computes for the open dialog.
- Consequence: `globals.css` keeps every `animation:` inside the single
  `@media (prefers-reduced-motion: no-preference)` block and gives each `data-motion` value its own keyframes:
  `palette` scales (`palette-in`), `sheet` and the mobile `drawer` rise (`sheet-in`), the desktop `drawer` slides
  from the right inside a nested `@media (min-width: 40rem)` (`drawer-in`), and `modal` uses the generic
  `dialog-in`; the bare `dialog[open]` rule stays as a fallback and `backdrop-in` is unchanged. All four
  dialogs (`command-palette`, `filter-sheet`, `drawer-shell`, `save-filter-dialog`) declare `data-motion`.
  `src/ui/motion-audit.test.ts` scans shipped TSX in both `src/` and `app/`, asserts every `<dialog>` declares
  one of the four values, forbids `animate-*`, `transition-all`, `transition-transform` and hover scale/translate
  utilities, permits only `transition-colors`, and proves defined keyframes exactly match those referenced in
  the safe block. `e2e/motion.spec.ts` reads `getComputedStyle(dialog).animationName`: `palette-in` for the
  default palette, `drawer-in` for the default desktop drawer, and `none` under `reducedMotion: "reduce"` for
  both, with durations at or under 0.01 ms (Chromium reports `0.01ms` as `1e-05s`). The scope remains entry
  motion on dialogs and the count ticker; there are no page transitions by design.

## D046 — Authorization is proved at the public boundary, and a foreign id answers like a missing one

- Why: reading the query layer does not prove that a route or action calls it with the session's `user_id`; a
  handler could pass a client-supplied value instead. A suite that mocked the query layer would only prove that
  delegation happens. Driving the shipped handlers with a mocked session and pool against Neon executes the real
  session→`user_id` path and every `where` clause, which is the claim the product makes when it says one account
  cannot see another's tracker.
- Consequence: `apps/web/src/applications/authorization.test.ts` imports the route modules directly (through a
  new `@/` alias in `vitest.config.ts`), mocks only `getSession` and `serverDatabase`, and proves: 401 on all
  twelve private routes with no session; 400 for a body the shared contract refuses; a list that contains only
  the caller's rows; identical 404 bodies for a foreign application/child and an id that never existed, with the
  owner's stage, checklist, notes and reminders unchanged afterwards; owner success including 201/204 statuses;
  and a calendar that carries only the session's events. `apps/web/src/filters/authorization.test.ts` does the
  same for the four saved-filter server actions (mocking `next/cache`), so a foreign filter id returns the same
  "no longer exists" answer, toggles nothing and records no digest. `alerts/reminders.test.ts` adds a
  scoped-delivery case: one account's run mails only its own due reminder, while the unscoped job path reads both.
  These suites skip when `DATABASE_URL` or the schema is absent, like the store suites, and clean their own rows.
  They do not prove Better Auth's cookie parsing (mocked); the Playwright signed-out checks cover that path.

## D045 — The admin review queue is a pipeline CLI command, and a decision touches only the queue row

- Why: `review_queue` exists so a human can settle a candidate the pipeline refused to accept on its own, but the
  repository has no admin role, allowlist or admin surface and the plan names none. Adding a web admin would mean
  a second authorization model (an `ADMIN_EMAILS` allowlist or a Better Auth role, the latter a schema change),
  and both widen the applicant-facing auth surface for a job one operator does occasionally. The operator already
  holds the database credential, so `DATABASE_URL` gates the same queue with no new account, role or page.
- Consequence: `bursary-pipeline review list` reads `review_queue` newest first (pending by default, optional
  `--reason`, `--status all`, and a 1–200 `--limit`) with the award left-joined for readability, and
  `review resolve --id <uuid> --decision <approve|reject|merge> [--notes] [--actor]` records
  `approved`/`rejected`/`merged` with `resolved_by`, `resolved_at` and optional notes. Only a `pending` row
  resolves: a second resolve, an unknown id and an already-resolved id all return null, so existence cannot be
  probed, and the output states that no catalogue row was changed because approving a queue row is not publishing
  the candidate. `review/args.ts` owns the grammar and its refusals, `review/format.ts` the human output,
  `review/queue.ts` the database boundary, and `commands/review.ts` opens the pipeline's own database and prints
  only an error name on failure (a driver message can carry the connection string). `drizzle-orm` became a direct
  pipeline dependency at the already-pinned `0.45.4`; no new package version and no schema change. Nothing writes
  `review_queue` yet — the pipeline job that will is P4-T06 — and there is no web admin surface by design.

## D044 — A reminder is marked sent only after the transport accepts it, and the calendar repeats the saved deadline

- Why: a reminder row is a promise the applicant made to themselves, so a "sent" status written before the
  message left — or after a console transport merely logged it — would be a claim the system cannot prove. One
  refused recipient must not cancel the others or consume the promise; staying `scheduled` is the honest,
  retryable state. An exported calendar must also agree with the tracker it came from: the application keeps
  the date the provider stated when it was saved (D041), so the export repeats that date rather than a
  refreshed or projected one, and an application whose provider stated nothing is skipped instead of given a
  guessed day (D012).
- Consequence: `src/alerts/reminders.ts` selects `reminders.status = 'scheduled'` with `send_at <= now`, joined
  to the owned application, its award and its account, ordered oldest first and capped at
  `REMINDER_BATCH_LIMIT` (50). `userId` is optional: the signed-in action passes it, and the Phase 4 job can
  read every due row through the same function. `deliverDueReminders` mails one row at a time, marks it
  `sent`/`sent_at` only after `send` resolved, and leaves a thrown transport on `scheduled` while the run
  continues; it returns `{ due, sent, failed }` and logs only an error name. The wording is pure
  (`reminderEmail`), repeats the stored deadline, says "not stated" when it is silent, and links the award and
  the tracker. `src/alerts/actions.ts` re-reads the session, uses `selectMailer()`, revalidates `/tracker`, and
  names the console transport rather than claiming an email; `ReminderTools` shows the due count and calls the
  action. `src/tracker/ics.ts` is pure RFC 5545: it skips an invalid or empty deadline, escapes
  `\\`, `;`, `,` and newlines, folds at 75 octets without splitting a multi-byte character, writes CRLF
  throughout, uses a passed `now` for `DTSTAMP`, an all-day `DTSTART;VALUE=DATE` with an exclusive `DTEND`,
  a stable `UID`, and one `VALARM` per scheduled reminder at its absolute instant. `/tracker/calendar.ics`
  answers 401 signed out, 503 on a failed read, and otherwise serves `text/calendar` as a `no-store`
  attachment. No schema change: `reminders` and its indexes arrived with P1-T02. The scheduled job remains
  P4-T06.

## D043 — A saved filter is the canonical filter, a digest chains periods, and mail is one interface

- Why: the URL is already the filter state (D029), so saving a second, differently-shaped representation would
  let the saved row and the page it links to disagree. A digest must also be a fact, not a guess: "new" means
  added to the catalogue in a window, and that window has to start where the last one ended or a missed send
  either repeats a month of awards or skips them. And a product that requires mail credentials to start is not
  a product a fresh clone can run, while a fake "sent" message is worse than an honest log line.
- Consequence: `packages/schema/src/saved-filter.ts` holds `savedFilterInputSchema` (name plus the shared
  `scholarshipFilterSchema`), the camelCase row (whose `query` is nullable when a stored object no longer
  parses), the alerts patch and the digest item/payload/summary contracts. `src/filters/form.ts` parses the
  page's own query string back through `parseFilter` and resets `page` to 1; the stored page is display state
  (D032). `src/filters/query.ts` scopes every statement by `user_id`, and `src/filters/actions.ts` re-reads the
  session in each server action (a server action is a public endpoint); Next checks those actions against the
  request origin, so they do not inherit the API's missing-CSRF gap. `nextDigestPeriod` starts at the previous
  digest's `period_end` (or seven days back), refuses an unreadable or future stored end rather than resending,
  and returns null when the last digest already reached today. `loadDigestCandidates` uses the shared `whereFor`
  plan plus `created_at > start` and `created_at < end + 1 day`, so a moved deadline is not "new". `sendDigest`
  inserts the `alert_digests` row before mailing; the unique (filter, period start, end) index makes a repeat
  send idempotent, and a transport failure deletes the pending row so a retry can deliver. `src/mail/mailer.ts`
  is one interface: the console transport logs a redacted recipient and never the body, and Resend is selected
  only when both `RESEND_API_KEY` and `MAIL_FROM` are set (the call is `fetch`, so no dependency). `/filters`
  says which transport is active and never claims an email left the building when it did not. The scheduled
  weekly job is P4-T06; until then Send now is the same path on demand.

## D042 — The board is seven columns over the applications API, reminders are derived once, and the header wraps

- Why: the tracker's promise is a handful of awards each at a different stage, so a card that cannot be moved is a
  list with extra steps; and a second store for checklists would drift from the application row the same way
  `saved_scholarships` would have (D041). A reminder is a lead time in an applicant's head, not a timestamp, and
  the timestamp it becomes must not move when the catalogue rolls forward — so the client names 7, 3 or 1 days
  and the server derives the instant from the deadline it saved. The five header controls no longer fit a 390 px
  row; a header that overflows widens the mobile layout viewport, which pushed the filter sheet's footer outside
  the visible screen, so the bar wraps instead of scrolling sideways.
- Consequence: `packages/schema/src/tracker.ts` holds the task, note, reminder and `trackerEntrySchema` contracts;
  `src/applications/tracker-query.ts` reads a board in four queries (`loadApplications` plus one batched query per
  child table) and is the only writer for the children. Every child write resolves the application with
  `user_id` in its `where` clause first, and a missing or foreign application and a foreign child answer the same
  404, so existence cannot be probed. Six routes (`POST /tasks`, `PATCH`/`DELETE /tasks/[taskId]`, `POST /notes`,
  `DELETE /notes/[noteId]`, `POST /reminders`, `DELETE /reminders/[reminderId]`) re-parse their bodies with the
  shared contracts and answer 401 without a session and 400 for a body they cannot accept.
  `reminderSendAt` puts the reminder at 09:00 UTC on the derived day rather than midnight, and silence or a lead
  time already past is refused with a message instead of being moved. `groupByStage` is pure and unit-tested: a
  column is nearest stated deadline first, a silent deadline last, then title and slug, so a reload never
  reshuffles rows. A card moves by pointer drag or by Move + arrow keys + Enter, with Escape to cancel and
  clamping at both ends; both paths call one `PATCH` and adopt only the row the server returned, and focus returns
  to the moved card's button. `?view=list` is a display choice in the URL (D029) and reads the same order. The page
  is private and `noindex`, redirects a signed-out visitor and shows an outage panel rather than an empty board.
  Reminders are stored but not delivered yet, and the page says so; P3-T07 sends them. The header uses
  `flex-wrap` below `sm` (`min-h-16`, `sm:h-16`), and the phone e2e checks the document is no wider than the
  layout viewport.

## D041 — Saving is the first tracker stage, and the API is the only writer

- Why: `saved_scholarships` and `applications` would be two truths for one intention, and a bookmark that never
  appears on the board is a dead end. One row per user and award, whose stage starts at `saved`, gives the Kanban
  tracker its first column for free and keeps the detail control, the API and the future board on one record. The
  provider's deadline is a fact at a moment in time, so saving copies it; a later rollover must not move a goal
  the applicant set (D020).
- Consequence: `packages/schema/src/application.ts` holds `saveApplicationInputSchema` (slug plus an optional
  stage, default `saved`), `applicationStagePatchSchema` and the camelCase `applicationSchema` row.
  `apps/web/src/applications/query.ts` is the only writer: every statement filters `user_id`, save is
  insert-or-return-existing, and the deadline snapshot is written once. `GET/POST /api/applications` and
  `PATCH/DELETE /api/applications/[id]` re-validate bodies, answer 401 without a session, 400 for a bad body, and
  404 for an id that is missing or owned by someone else — the same answer, so existence cannot be probed.
  Responses carry `Cache-Control: no-store`. `ApplicationControl` posts to those endpoints and adopts only a
  response it can parse; the server-rendered first state avoids a Save flash, and a failed read shows
  `unavailable`, never `none`. `saved_scholarships` stays unused rather than duplicating the truth.

## D040 — Matching is a tri-state score where stated hard requirements exclude and every point is explained

- Why: a personal match is a claim about the applicant, so it must not turn a missing answer into a veto or a
  guess. An award that states a level, citizenship, residency or minimum grade the applicant cannot meet is not
  a lower-ranked option — it is not an option; a destination or field the applicant did not choose is a
  preference, not a bar. And a score nobody can inspect is a black box, so the same object must carry its
  reasons.
- Consequence: `src/match/reasons.ts` holds one check per criterion and `src/match/evaluate.ts` tallies eight
  weights: level and citizenship 20, residency and GPA 10, age 5 (hard — a stated mismatch excludes), study
  destination 15, field 10 and need 10 (soft — a mismatch only lowers the score). `unknown` adds no weight and
  never excludes, and the score is `round(100 × earned / possible)`, so an award that states little is not
  penalised for its silence. GPA is compared as a fraction of each scale, so 88/100 can meet 3.5/4. An empty
  `citizenship_in` with no exclusions still means open to all (D028). `loadMatchCandidates` reads every live
  award with its full eligibility row; `rankMatches` drops hard mismatches and orders by score, nearest deadline
  (unknown last), title and slug. `/matches` is private and `noindex`, shows an onboarding prompt for a blank
  profile rather than a scoreless list, an outage panel rather than an empty catalogue, and at most 50 cards;
  each card carries a `Fit N/100` badge and a native `<details>` panel naming every match, gap and unknown.
  Ruled-out awards are counted, never silently hidden. The public catalogue still passes no `match`, because a
  visitor without a profile has nothing to compare.

## D039 — Onboarding shares the profile contract, and the browser journey runs on the trusted origin with a self-cleaning account

- Why: a form and a server action that each decide what a blank field means will eventually disagree, and a
  blank GPA must stay unknown rather than become `0`. The onboarding pages are private, so they must not be
  indexed and must not render an empty form over a failed read — saving that would erase the stored answers. The
  browser gate also needs a real account, so it must create and remove one honestly instead of leaving rows in
  the development database.
- Consequence: `src/profile/form.ts` is the only string ↔ contract conversion (`toProfileInput`), and the same
  `profileInputSchema` validates again inside `saveProfileAction`, which re-reads the session because a server
  action is a public endpoint. `/sign-in` is one form that switches between creating an account and signing in;
  `/onboarding` is `noindex`, redirects to `/sign-in` when signed out, and shows an outage panel instead of a
  blank form when the read fails. The header's `Account` link is static, so the root layout still reads no
  cookies and a signed-in visitor is redirected server-side. `ProfileForm` keeps `languageTests` from the stored
  row through a save even though no control renders it yet. The Playwright journey uses a timestamped
  `playwright-*@example.org` account, and `e2e/global-teardown.ts` runs `packages/db/scripts/cleanup-e2e.mjs`,
  which deletes the profile row explicitly (no FK yet) before the user. Better Auth trusts only `siteUrl()`, so
  the suite moved from `127.0.0.1:3000` to `localhost:3000`; any other origin needs `NEXT_PUBLIC_SITE_URL`.

## D038 — Auth is Better Auth on our own Postgres, generated schema, and an instance created on first request

- Why: D001 chose Better Auth so sessions live in the database we already operate, with the same behaviour
  locally and in production. Phase 3 needs an account before it can store a profile, a tracker or alerts, and
  the auth tables must match what the library actually queries — hand-writing them would drift on the next
  upgrade. Email and password is the one method enabled: it needs no external provider or secret, works offline,
  and lets the HTTP gate prove the whole cycle in this task. Email verification and password reset require a
  mail transport, which P3-T06 owns, so they are off rather than pretended.
- Consequence: the four tables (`user`, `session`, `account`, `verification`) are produced by
  `pnpm dlx auth@1.7.30 generate --adapter drizzle --dialect postgresql` into
  `packages/db/src/schema/auth.ts`, exported from the schema barrel, and turned into migrations by
  `pnpm db:generate`; the file is regenerated, never edited. `getAuth()` builds the instance on first use
  because a route module is imported by `next build`, and constructing a drizzle pool there would make every
  build demand `DATABASE_URL`; `toNextJsHandler` accepts the request function, so the laziness survives the
  route. The instance uses the one `serverDatabase()` pool (the old `src/search/server.ts` is gone), and
  `nextCookies` stays last so server actions can set cookies. `BETTER_AUTH_SECRET` is read from the environment;
  absent, Better Auth derives a per-process secret — acceptable for a clone, a deploy blocker (STATUS.md).
  `profiles.user_id` remains plain text for now; a foreign key to `user.id` needs a CR because it changes the
  Phase 1 schema. The profile contract splits into `profileInputSchema` (what a form sends, defaults applied,
  `null` means unstated) and `profileSchema` (the stored row, nullable arrays), and `saveProfile` replaces the
  row wholesale so clearing an answer really clears it.

## D037 — Country labels come from a committed ISO map, never from `Intl.DisplayNames`

- Why: the first Playwright run exposed React error #418 on every page — a text mismatch in the server HTML
  ("Hong Kong SAR China") against the client render ("Hong Kong"). Node and Chromium ship different CLDR
  versions, so `Intl.DisplayNames` is not a deterministic renderer. React repaired the tree by re-rendering the
  document, which discarded the `data-theme` attribute the inline bootstrap had written, so the chosen theme
  vanished on reload. A label must be one fixed string on both sides.
- Consequence: `scripts/generate-country-names.mjs` writes `apps/web/src/search/country-names.ts` from
  `packages/db/seeds/countries.json`, and `countryName` is a plain map lookup that falls back to the code itself.
  `labels.test.ts` fails when the map and the seed drift, so a new country cannot arrive without both. Names are
  raw ISO 3166 names ("Korea, Republic of"), which is the honest catalogue value rather than a prettified one;
  the facet, the card, the detail page, the JSON-LD and the OG card read the same function.

## D036 — The browser gate measures the production build, and its budgets are mostly errors

- Why: hydration, streaming and the intercepted routes behave differently in `next dev`, and a gate that only
  passes in development mode proves nothing about what ships. Axe and Lighthouse are the two checks the plan
  named, and accessibility is part of "done", so a regression must fail the build rather than warn.
- Consequence: `pnpm e2e` builds first and `playwright.config.ts` starts `next start` on `127.0.0.1:3000`; a CI
  run is serialised to two workers with retries and a GitHub reporter, while locally the server is reused if one
  is already up. `e2e/a11y.ts` audits with the WCAG 2.0/2.1/2.2 A and AA tags plus `best-practice`, so the suite
  catches things a strict WCAG filter misses (and it caught a real WCAG 2.5.3 failure: the palette trigger's
  visible "Ctrl K" keycap was absent from its accessible name, so the keycap is now generated content next to
  `aria-keyshortcuts`). `lighthouserc.cjs` makes accessibility, best practices and SEO errors, performance and
  the LCP/TBT budgets warnings, and CLS an error, because a shared CI runner makes timing noisy while layout
  stability is not a machine-speed measurement. `scripts/lighthouse.mjs` sets `CHROME_PATH` to Playwright's own
  Chromium, so the laptop and the runner measure the same browser; LCP is 0.2 s and CLS 0 on both surfaces today.
  The Lighthouse run found `/favicon.ico` 404ing (best practices 0.96), fixed by `app/icon.svg`. The CI
  `browser` job migrates and seeds a `pgvector/pgvector:pg16` service before the build, so the journeys read the
  committed dataset rather than a mock.

## D035 — Metadata and JSON-LD derive from the record, and the card draws the same facts

- Why: the document a crawler reads and the page a reader sees must not diverge, so both come from the one
  `loadScholarshipDetail` call (React `cache` scopes it to the request). Structured data is a claim about the
  record, so it repeats only what the record proves: an amount exists only when minimum and maximum are the same
  stated figure with a currency, and `eligibleRegion` only when the provider named study countries. The reader
  also needs a shareable card that does not invent an award or a deadline.
- Consequence: `src/scholarship/metadata.ts` builds title, description, a slug canonical and matching
  Open Graph/Twitter tags, and `app/layout.tsx` supplies `metadataBase` plus the `%s | Bursary` template from
  `siteUrl()` (`NEXT_PUBLIC_SITE_URL`, origin only, localhost fallback, malformed value ignored). The full page
  emits a schema.org `MonetaryGrant` — funder, `sameAs` as the provider source, `dateModified` from
  `lastVerifiedAt` — serialised with `<`, `>` and `&` escaped, so a title cannot close the script element; the
  intercepted drawer emits nothing, because a second document record inside a dialog would describe a page that
  does not exist. `src/scholarship/og.ts` derives the card copy, saying "Amount not stated" or "Deadline not
  stated" where the record is silent, and `app/s/[slug]/opengraph-image.tsx` renders 1200×630 with the
  self-hosted faces, a process-level font cache and a fallback to the built-in face. This Satori build cannot parse
  a variable font (its fontkit never loads `name`, so `fvar` throws), so `src/fonts/static.ts` drops the variation
  tables and keeps the default instance rather than committing a second copy of each font. `formatAmountRange`
  collapses equal bounds, so an exact award reads `€1,400` once instead of as a one-value range.

## D034 — Sheets are native dialogs at both sizes, and motion is opt-in per media query

- Why: the filter rail is a long column, so above the results on a phone it buries the catalogue, while a second
  rail implementation would drift from the desktop one. The detail drawer already needed a modal frame. A native
  `<dialog>` supplies Escape, focus containment and the inert background, and a media query is more honest than
  shortening an animation: reduced motion means no entrance motion at all, not a faster one.
- Consequence: `FilterSheet` is a `lg:hidden` trigger that opens a native dialog holding the same `FilterRail`;
  `idPrefix="sheet-"` keeps the duplicated checkbox and save-dialog IDs unique, and choosing a facet navigates
  the URL without closing the sheet so several filters can be set in one visit. The desktop rail sits in a
  sticky `hidden lg:block` column. `DrawerShell` is a full-width 92dvh bottom sheet on phones and a right-hand
  `max-w-xl` panel from `sm`; `max-h-none` is required because the UA dialog `max-height` otherwise clips the
  panel. `dialog[open]` and `::backdrop` animate only inside `@media (prefers-reduced-motion: no-preference)`,
  while the base reset still caps every transition. `src/ui/motion-audit.test.ts` reads the shipped
  `globals.css` and fails if any `animation:` declaration sits outside that query, so a future animation cannot
  silently ignore the preference. Filtering on a narrow screen without JavaScript is a known gap: the link
  still filters, but setting one needs the trigger.

## D033 — The drawer and the full page share one loader, and the checklist has three honest states

- Why: an intercepted route that fetched the record its own way would eventually disagree with the page a
  refresh renders, and a drawer that only exists client-side cannot be linked or read without JavaScript. The
  eligibility checklist faces the same honesty problem as the seed: a field the provider never stated must not
  look like a "no", while an explicit exclusion really is one.
- Consequence: `loadScholarshipDetail` reads the scholarship, its eligibility row and its evidence once, and both
  `app/@drawer/(.)s/[slug]/page.tsx` and `app/s/[slug]/page.tsx` render the same `ScholarshipDetail`. The
  intercepted route wraps it in `DrawerShell`, a native `<dialog>` opened with `showModal`, so Escape, focus
  trapping and the inert background come from the browser; Close, Escape and a backdrop click all call
  `router.back()`, returning to the filtered URL the reader came from. A direct visit or refresh renders the
  page, which is also the no-JavaScript path. `notFound()` is called outside the query's `try/catch`, because it
  throws and would otherwise be swallowed into the outage panel; a database failure shows `DetailUnavailable`,
  never a false 404. `eligibilityChecklist` returns `yes | no | unknown`: absent arrays and nulls are `unknown`,
  an explicit `false` is `no`, and an empty `citizenship_in` with no exclusions is the documented "open to all"
  `yes` (D028). Each row names the evidence field paths that can prove it and folds the first stored verbatim
  quote; the wording says these are the provider's statements, not a personal match, which lands in P3-T03.

## D032 — Display choices share the URL, pagination links are canonical, and virtualization is CSS

- Why: sort and page size change how the same result set is shown, not which awards match, so they belong in
  the link but not in the filter chips or "clear all". Building pagination on the server keeps it working
  without JavaScript, and deriving every href from `serializeFilter` means a page link cannot lose a filter or
  a page size. A JavaScript list virtualizer would add a dependency and a client render for pages that hold at
  most 48 rows; the browser already skips off-screen layout when asked.
- Consequence: `ResultControls` writes `sort` and `size` through `patchFilter`, which returns to page one, and
  `CLEARED_FILTERS` deliberately leaves both alone. `Pagination` renders only when `pageCount > 1`, clamps a
  hand-edited page number to the last real page, and uses `rel="prev"`/`rel="next"`; its hrefs carry the whole
  canonical filter. A page beyond the end is its own empty state rather than a blank list, and an outage stays
  distinct from an empty catalogue. Result rows carry `.result-row` (`content-visibility: auto`,
  `contain-intrinsic-size: auto 20rem`) as progressive enhancement: a browser without support renders every
  row normally. `EmptyResults` diagnoses in order: rows exist on another page, then a search term, then active
  filters, then an empty catalogue, so the heading never blames the wrong cause.

## D031 — The meters visualise, the labels state

- Why: awards span several orders of magnitude, so a linear bar would flatten most of the catalogue into a sliver;
  and a decorative bar must never be the only place an amount appears, or a screen reader and a black-and-white
  printout would lose it. The effort enum already has five ordered levels, so pips can show position without a
  second scale.
- Consequence: `awardFraction` is logarithmic over a 100,000 ceiling, clamped at both ends; `awardSpan` fills the
  interval between a known minimum and maximum, uses the whole track for an open maximum and a small marker for
  an open minimum, and returns null when both are unknown so no bar is drawn. The exact `formatAmountRange` text
  always sits beside the bar, and the bar is `aria-hidden`. `effortPips` fills one pip per enum position and none
  for an unknown level, with the level named beside it. Deadline urgency counts UTC days: passed or today is
  danger, the final week is warn, the rest of the month is a neutral day count, and anything further names the
  date. `CountTicker` eases the total with `easeValue` over 450 ms, hides the moving number from assistive
  technology and puts the final `${n} scholarship(s)` in an `sr-only` live region; `useReducedMotion` skips the
  animation. Cards stay server components; the page passes one `today` so every card on a page agrees.

## D030 — The palette parses one line into a filter plus its explanation

- Why: a command palette that guesses at a half-understood token would produce a filter nobody asked for and
  cannot see. Returning the filter together with what was recognised and what was skipped makes the preview and
  the applied link the same object, and keeps every refusal visible. Because the filter is URL state (D029), the
  palette must read the current URL when it opens and write the next one when it applies.
- Consequence: `search/tokens.ts` returns `{ filter, recognised, problems }`. `patchFilter` resets the page and
  only the fields the line mentions move: list fields add and dedupe, scalar fields replace, free words replace
  `q`. A currency pass runs before everything else, so `amount:>5000 cur:EUR` and `cur:EUR amount:>5000` agree;
  an amount without a currency is reported, never converted. Quoted spans keep multi-word values, and a token
  starting with a quote stays free text even when it contains a colon. A token is applied whole or skipped whole,
  so `level:pg,bogus` changes nothing; the vocabulary (aliases, enum labels, amount shapes, dates) lives in
  `token-syntax.ts` and is tested with the parser. The palette is mounted once in the root layout and the header
  trigger shares a module store with it, so `Cmd/Ctrl+K` works on every page. Opening reads
  `window.location.search` instead of `useSearchParams`, which keeps the static shell free of a Suspense
  boundary; applying always navigates to `/` with the canonical query. A native `<dialog>` supplies focus
  trapping and Escape, and its `close` event keeps the store in step with Enter, Cancel, Escape and a backdrop
  click.

## D029 — The URL is the filter state, and the rail reads its own counts

- Why: a filter kept in component state cannot be shared, bookmarked or restored by the back button, and two
  copies of the state (client and server) drift. Keeping the filter in the query string makes the server the only
  place results are computed and makes the link itself the saved filter until accounts exist.
- Consequence: `search/url.ts` parses every parameter through the shared schema, dropping a bad value without
  discarding the rest; a range that is the wrong way round is dropped as a pair rather than half-applied.
  Serialising is canonical (defaults omitted, lists sorted), and `patchFilter` returns to page one whenever a
  filter changes. The rail renders the self-excluded counts from P2-T06, disables a zero-count option so a click
  cannot produce an empty result, and folds lists longer than eleven into a `<details>` disclosure. Filter changes
  push a new URL inside `useTransition`, so the bar and the rail can show "Updating results…" and the back button
  walks the filter history. "Clear all" resets filters only, not sort or page size. `SaveFilterDialog` does not
  pretend to persist: it states that saved filters arrive with the account in Phase 3 and offers to copy the
  current link, which really is the filter. `packages/db/src/client.ts` builds its repository-root URL from parts,
  because Turbopack treats a literal `new URL("../../../", import.meta.url)` as a module reference and failed the
  build; the built `/` route is dynamic (`ƒ`), which is the price of server-rendered results.

## D028 — The filter becomes a pure plan, and facets count themselves out

- Why: the rules that decide what a filter means (when a null still matches, which clause a facet owns, when a
  combination cannot be answered) are product rules, not SQL. Keeping them in a pure function makes them
  unit-testable without a database, keeps the SQL builder to a translation role, and puts the "unknown is not
  failure" rule in one visible place.
- Consequence: `buildPlan(filter, exclude?)` returns ordered clauses; `exclude` drops only the facet's own clause,
  which is what gives a facet its self-excluded count while the other filters stay applied. An amount range with no
  currency is an `impossible` clause rather than an implicit conversion, because a guessed exchange rate is a
  fabricated number. Empty `citizenship_in` means open to everyone; an empty study-country or discipline list is
  unknown and matches only when `includeUnknown` is set. Array filters go through Drizzle's `arrayOverlaps` /
  `arrayContains` / `inArray` helpers, because a bare `sql` array parameter produced malformed literals. Rows are
  ordered by the chosen sort plus `scholarships.id`, so pagination cannot repeat a row when the sort key ties. The
  integration suite skips when `DATABASE_URL` or the `scholarships` table is absent, so CI without a seeded database
  still runs the pure plan tests.

## D027 — The shell lives in the root layout, and the toggle reads the bootstrap's result

- Why: a header rendered per page would drift, and the skip link only helps if it is the first focusable element
  in the document. The toggle faces a hydration constraint: the server cannot know the cookie or the OS setting,
  so any label derived from the theme at render time would either mismatch or lie.
- Consequence: `<SkipLink />`, `<TopBar />` and the theme script are the first three body elements; every page
  supplies `<main id="main">`. `ThemeToggle` renders the same markup on the server and on the first client render
  (`Switch to dark theme`, moon icon), then adopts `data-theme` from `<html>` in an effect and flips it with
  `applyTheme`, which also rewrites the cookie. The header sits at `z-index: var(--layer-header)` and uses
  `bg-paper/95` with a backdrop blur, so scrolling content does not bleed through. Iconography is inline SVG with
  `aria-hidden`, not an icon dependency.

## D026 — Primitives are class-only, and reduced motion is read through one store

- Why: the contrast audit only describes what the interface actually renders if components paint with the token
  utilities; inline colours would bypass it. And a per-component `matchMedia` read would subscribe once per
  component, disagree about the server snapshot and re-check after paint.
- Consequence: `src/ui` holds `Button`, `Input`, `Select`, `Checkbox`, `Badge`, `Card`, the `cx` joiner and
  `useReducedMotion`. Every variant uses an audited pair (`on-accent` on `accent`, `ink` on `surface` or
  `surface-sunken`, `accent` on `paper`/`surface`) and the global `:focus-visible` ring in `globals.css` is never
  removed, so no primitive can opt out of a visible focus state. `useReducedMotion` reads a single module-level
  store through `useSyncExternalStore` with a server snapshot of `false`; the media-query listener is attached once
  and unsubscribed on unmount. Component tests render static markup and assert attributes and classes, which
  required `oxc.jsx.runtime = "automatic"` in `vitest.config.ts` because the app tsconfig keeps `jsx: preserve`
  for Next. Animation itself starts in P2-T05, and the rendered motion check belongs to P2-T14.

## D025 — Two self-hosted variable faces, and the paper grain is an inline SVG tile

- Why: `next/font/local` keeps the build deterministic and offline, avoids a third-party request before the first
  paint, and removes the privacy and availability questions a font CDN brings. Variable faces cover the whole
  weight range in one file per family, and a serif display face against the warm paper palette carries the
  editorial tone the product wants.
- Consequence: `Inter` (body) and `Fraunces` (headings) are committed under `apps/web/src/fonts` with their OFL
  licences, wired in `fonts.ts` and applied as the two classes on `<html>`; `tokens.css` keeps the fallback stacks
  behind the injected `--font-body-face` / `--font-heading-face`. The tokens are named `--font-body` and
  `--font-heading` because a `--font-display` token would collide with Tailwind's `--font-display` mapping. The
  grain is an SVG `feTurbulence` data URI (`--texture-grain`, 5.5% light / 9% dark), so no texture request and no
  image asset; its opacity stays low enough that the audited background ratios still describe what users see.
  Swapping a family means replacing the file, its licence and the README row, not editing a CDN URL.

## D024 — The theme is applied by an inline body script and mirrored in a cookie, not read at SSR

- Why: reading the cookie with `cookies()` in the root layout would make every route dynamic and cost the static
  shell this phase is built on, while a client-side effect runs after the first paint and flashes. A synchronous
  inline script satisfies both requirements for the price of one small string.
- Consequence: `THEME_SCRIPT` is the first element in `<body>`, reads the `bursary-theme` cookie, falls back to
  `prefers-color-scheme` and stamps `data-theme` plus `color-scheme` on `<html>` before the body is parsed.
  `applyTheme` writes the same cookie (`path=/; max-age=31536000; samesite=lax`) so the next visit is decided
  without waiting for JS; P2-T05's toggle is its only caller. `<html>` carries `suppressHydrationWarning` because
  the script changes attributes React did not render. The script is inlined, so the Phase 4 CSP task must allow
  it by nonce or hash. The tests execute the shipped string against stubbed `window`/`document`, so they prove the
  script the browser runs rather than a parallel copy; a real-browser flash check rides with Playwright in P2-T14.

## D023 — Design tokens live in CSS, and the contrast audit reads the shipped stylesheet

- Why: a token file plus a TypeScript mirror would drift, and a generated mirror adds a build step that can be
  skipped. Reading the same bytes the browser ships makes the audit evidence rather than a claim, and keeps
  `apps/web/app/tokens.css` as the only place a colour is defined.
- Consequence: `globals.css` maps the tokens into Tailwind v4 with `@theme inline`, so utilities resolve to
  `var(--paper)` and a `[data-theme="dark"]` switch repaints without a second compiled theme. `src/theme/color.ts`
  implements the WCAG 2.2 relative-luminance and ratio maths, `css-tokens.ts` strips comments and reads one
  selector block, and `contrast.ts` lists every text (4.5:1) and control/focus (3:1) pair the interface renders.
  `pnpm check:contrast` audits the real file in CI. The audit fails loudly on a missing token, which caught the
  block reader dropping the first declaration of a block. The mono token is named `--font-code` because a
  `--font-mono: var(--font-mono)` theme mapping would be a CSS cycle.

## D022 — Build-script approvals live in `allowBuilds`, and esbuild is pinned as a direct devDependency

- Why: pnpm 11 moved the dependency build allowlist to `allowBuilds` and only migrates `onlyBuiltDependencies`,
  so the old key left every fresh install with `ERR_PNPM_IGNORED_BUILDS`. Fixing that exposed a second defect:
  pnpm 11 recorded vite's optional peer `esbuild@0.28.2` as an empty lockfile snapshot, so its postinstall
  resolved the hoisted `0.25.12` platform binary and failed the install. A CI gate that cannot install is not a
  gate, and the release tag had a red run.
- Consequence: `pnpm-workspace.yaml` carries `allowBuilds: {esbuild: true}` and root `devDependencies` pin
  `esbuild@0.28.2`, which makes pnpm record all 26 `@esbuild/*` platform packages. The lockfile diff is limited
  to that graph — a from-scratch re-resolution was discarded because it also bumped unrelated transitive
  packages. The pin is a workaround for the pnpm resolution bug, not a product dependency; revisit when a pnpm
  release records peer-provided optional dependencies correctly. Any future dependency with a build script must
  be added to `allowBuilds` or installs fail on purpose.

## D021 — The end-to-end chain runs offline, and only new verified records are accepted

- Why: Phase 1 has no real extractor (CR-5) and no writer yet, but the wiring between extractor, verifier,
  dedupe and rollover must be proven before any scheduled crawl exists. Running the chain on committed
  fixtures keeps it deterministic and repeatable.
- Consequence: `runEndToEnd` takes cached documents plus an extractor, verifies every candidate, then applies
  dedupe: an identity duplicate is skipped, a trigram match below the duplicate threshold becomes a review item
  and is not accepted, and only a new verified record is rolled over and counted as accepted. `extract` exposes
  the chain on one document, and the seed dataset can be supplied as the existing catalogue. Nothing is fetched
  and nothing is persisted; events, review items and cycles are returned to the caller.

## D020 — Rollover closes a passed cycle and projects the next one, but never rewrites the stated deadline

- Why: a projected deadline is arithmetic over a past fact, not something the provider said. Overwriting
  `next_deadline` with it would launder a guess into the record and defeat the evidence rule; ignoring the next
  cycle would hide a real upcoming opportunity. The two facts therefore live in different places.
- Consequence: `rolloverRecord` leaves `unverified` records untouched, reopens a record whose stated deadline is
  still in the future, and, once the deadline passes, sets the record to `expected` (or `closed` when the
  recurrence has no successor) while drafting a `closed` cycle for the old date and an `expected` cycle with
  `projected = true` for the successor. `annual` advances 12 months and `biannual` 6 months, clamped to
  month-end; a stale witness advances until the projection is genuinely after `today`. The stated
  `next_deadline` is unchanged, and `scholarship_cycles` writes wait for the end-to-end task.

## D019 — Confidence is 60% proven claims plus 40% extractor confidence

- Why: a record that proves every claim on its page is more trustworthy than one that proves none, but the
  extractor's own confidence still carries information the coverage number cannot see. Keeping the two parts
  separate makes the score explainable and keeps ranking out of it.
- Consequence: `verifyAndScore` runs `verifyExtraction`, then scores the proven-claim coverage at 60% and the
  extractor's confidence at 40%. A rejected candidate scores `0`. The score maps to `verified` (no claims
  removed), `extracted` (some claims nulled) or `rejected`, and is written into the record and its
  `verificationEventSchema` event with the source, timestamp, HTTP status, content hash and actor
  `pipeline`. The event is constructed and validated but not persisted; `review_queue` and
  `verification_events` writes land with the end-to-end task.

## D018 — Dedupe duplicates on identity, queues everything else for review

- Why: a wrong automatic merge deletes a real award, while a missed duplicate is recoverable. URL and fingerprint
  equality are identity facts; a similar title is only a hint, especially across providers.
- Consequence: `dedupeCandidate` returns `duplicate` for the same canonical URL or the same normalised
  title/provider/country fingerprint. A trigram similarity at or above `0.55` but below `0.9` returns `review`
  with a schema-valid `duplicate` review item carrying the similarity and both URLs; at or above `0.9` it is a
  duplicate. Ties keep the first existing record. The thresholds are provisional until real duplicates are
  observed, and the review item is not persisted until P1-T13/T15 write `review_queue`.

## D017 — Normalisers are pure, reference-driven, and ambiguity returns null

- Why: turning `£1,712`, `Republic of Korea` or `15 January 2027` into canonical values must be reproducible and
  must never depend on a bundled copy of a taxonomy that can drift from the database. The normalisers therefore
  take the reference rows from the caller, and the tests run against the committed seeds.
- Consequence: `normalize/currency.ts` maps ISO codes, words and symbols; bare `$` is USD and bare `¥` is JPY, and
  an ordinary word such as `try` or `PHP` is not mistaken for a code because a code must sit next to an amount.
  `normalize/country.ts` resolves alpha-2/alpha-3, ISO names in any token order and a short list of common forms
  such as `UK`; `normalize/institution.ts` matches ROR names; `normalize/discipline.ts` maps only the eleven
  ISCED-F broad fields plus explicit synonyms. Numeric dates default to day-first and impossible dates fail.
  `classifyEffort` keeps D013: no description means null, never `no_essay`.

## D016 — The pipeline verifier nulls unproven claims and rejects a candidate without a level proof

- Why: the seed sanitizer already proved that estimating an amount or eligibility flag silently corrupts the
  product. The pipeline needs the same rule at the extractor boundary, plus the two checks that make a snippet
  meaningful: the number and the currency the snippet claims must actually appear in it.
- Consequence: `verifyExtraction` re-parses the candidate, audits every eligibility, amount and deadline claim
  against the visible page text, and sets an unproven field to null or an empty list while deleting its evidence
  entry. Amounts and their currency are removed together so a record never keeps a number without a unit.
  `eligibility.levels` cannot be null, so a candidate without a proven level is rejected instead of guessed.
  Confidence scoring and `verification_events` remain P1-T13.

## D015 — JSON-LD and RSS are read by small deterministic parsers, not a DOM or XML library

- Why: the approved stack has no HTML or XML parser, and a new dependency would need a Change Request. Discovery
  needs typed candidates and reproducible failures, not a browser-grade DOM. JSON is parsed with `JSON.parse`;
  feeds are scanned with anchored expressions over the small RSS 2.0 and Atom subset the pipeline consumes.
- Consequence: `parse/jsonld.ts` expands `@graph` and nested nodes, matches `@type` case-insensitively and reports
  a malformed block instead of throwing. `parse/rss.ts` handles CDATA, entities, self-closing Atom links and
  categories, and leaves absent fields null. `pipeline parse --file <path>` inspects a cached document. The
  approved entry pages carry no scholarship JSON-LD, so P1-T10 still has to follow links to individual awards.

## D014 — Phase 1 crawl state is a local JSON file; the database takes over with the crawler job

- Why: P1-T08 has to prove conditional GET and content hashing before the pipeline writes to Postgres. Pulling
  `@bursary/db` into the pipeline package now would add a dependency and a database round-trip for a task whose
  contract is HTTP politeness.
- Consequence: validators and hashes live in the git-ignored `packages/pipeline/var/crawl-state.json`, keyed by
  URL, and every crawl result is reported on stdout. The file is not shared between machines, and P1-T13/T15 must
  move this state into `source_documents` before any scheduled crawl.

## D013 — `effort` is classified only from a fetched page, and a missing classification drops the record

- Why: the seed contract requires one of five effort levels and the product shows effort pips. Inferring
  "no essay" from the absence of a writing requirement, or guessing from memory, would turn a product claim into
  fiction.
- Consequence: a draft whose page never states essays, references, portfolios or a form is dropped rather than
  assigned a default. Recovery passes may add a second official page (for example an application-guidance page)
  when it states the requirement; the page is fetched and cached in the same session. The dataset therefore grows
  more slowly than a padded one, and 22 records stand against the 60 target under CR-10 option A.

## D012 — Unproven claims are nulled, never estimated

- Why: a seed record that keeps an unbacked amount or eligibility flag is worse than one that admits the
  gap, and the drafts routinely carried values without evidence.
- Consequence: `sanitizeSeedRecord` deletes any amount, deadline or eligibility claim whose snippet is
  absent, is not verbatim on the fetched page, does not state the number, or lacks a currency token.
  `eligibility.levels` cannot be null, so a record whose level is not on the page is dropped instead of
  guessed. Evidence snippets may be reused across fields only when they genuinely state both values
  (`£1,712 per month` proves the amount and the currency). `last_verified_at` is stamped with the fetch date.

## D011 — Taxonomy seeds are fetched, broad-only, and idempotently loaded

- Why: filters must key on stable identifiers, and seed rows must be reproducible rather than typed by hand.
- Consequence: countries come from the lukes/ISO-3166 dataset (249 rows), disciplines are the 11 ISCED-F
  2013 broad fields (`00`–`10`, so `code = broad_code` until narrow fields are mapped), and institutions are
  an 8-row ROR v2 subset recorded with full `https://ror.org/…` IDs. `pnpm db:seed:taxonomy` validates every
  file with Zod, upserts, and deactivates countries missing from the file instead of deleting them.

## D010 — Pin Next 16.5.0 / React 19.3.1 and TypeScript 5.9.3

- Why: these are the current registry versions compatible with each other. TypeScript 7.0.2 is current but
  outside the peer range (`<6.1.0`) of `typescript-eslint` 8.74 and `eslint-config-next` 16.5.
- Consequence: no TypeScript 7 until the lint toolchain supports it. Versions are pinned exactly and recorded in
  the lockfile; re-check with `pnpm view` at each phase start.

## D009 — GitHub account is `archanagaur175-glitch`

- Why: `archanagaur175` returns 404; the authenticated gh account is `archanagaur175-glitch` (id 227294265).
  The human approved using it.
- Consequence: repository owner and noreply commit address use this login. No global git config changes.

## D008 — Neon is the dev database; Docker is optional

- Why: Docker is not installed on the development machine and the human approved a Neon free-tier database.
- Consequence: `DATABASE_URL` lives in a user-owned `.env`. `docker-compose.yml` remains for contributors with
  Docker and for CI-style local checks. `pnpm db:ping` reads only the environment and never prints the URL.

## D007 — Public-repository safety checklist before every push

- Why: the repo is public; state files and commits could leak paths, emails or credentials.
- Consequence: `pnpm prepush:check` scans tracked files, checks for `.env*`, and verifies commit emails are the
  GitHub noreply identity. Its result is recorded in `STATUS.md`.

## D006 — TypeScript 5.9.3

- See D010.

## D005 — Fonts self-hosted via `next/font/local`

- Why: deterministic, offline-safe builds and no third-party font requests; approved amendment.
- Consequence: OFL font files are committed in Phase 2. `next/font/google` is not used.

## D004 — Seed dataset policy

- Why: trust is the product. Fabricated scholarship data is worse than missing data.
- Consequence: only scholarships whose official page was fetched in-session are seeded, with `source_url` and
  `last_verified_at`. Unreachable sources are stored as `unverified` with null fields. If fewer than 60 can be
  verified, a Change Request reports the real count instead of padding.

## D003 — Pipeline runs compiled output, scripts run as `.mjs`

- Why: avoid adding a TypeScript runner dependency. Node 22 executes `.mjs` tooling directly; the pipeline is
  compiled with `tsc` and run with `node dist/cli.js`.
- Consequence: no `tsx`/`ts-node`. Build step required before running the pipeline CLI.

## D002 — pnpm workspaces without Turborepo

- Why: Turborepo is not in the approved stack. Plain `pnpm --filter` scripts are enough at this size.
- Consequence: root scripts orchestrate workspace packages; caching is left to CI.

## D001 — Better Auth (decided)

- Why: sessions live in our own Postgres through Drizzle, no vendor lock-in, identical locally and in production.
- Consequence: implementation lands in Phase 3 (P3-T01). Supabase Auth is not used.

## Approved change requests (CR-1 … CR-8, 2026-12-05)

- CR-1: create a public GitHub repo `bursary` under the approved account; MIT license.
- CR-2: repo-local noreply commit identity, never global config; verify before first push.
- CR-3: Better Auth.
- CR-4: Phase 1 sources = Erasmus Mundus, DAAD, one Tier B sitemap page (Edinburgh), after robots/ToS sign-off.
- CR-5: `MockExtractor` only in Phase 1.
- CR-6: `packageManager` pnpm 11.9.0, `engines.node >=22`, Neon dev database, compose kept optional.
- CR-7: public-repo safety rule and pre-push checklist.
- CR-8: CI uses the pgvector Postgres service, `db:ping`, gitleaks, and the YAML-parse test.
