# CR-17 — Global source research: robots.txt and ToS findings

- **Status:** **pending human sign-off** (research 2026-12-23) — no global host is approved or enabled by this
  document. `GENERIC_HOST_CONFIGS` still holds only the 15 approved US host configs, `sources.seed.yaml` still
  lists the 18 approved sources (3 original + 15 US), and the live catalogue is **186** awards (gap to 2,000:
  **1,814**).
- **Scope:** CR-17 step 8 global-wave source research after the US Wave 1 completion, presenting candidate hosts,
  robots.txt/ToS findings, conditions and dispositions for human sign-off before any enablement.

## Method

- One-off research on 2026-12-23 fetched each host's `/robots.txt`, entry/hub/listing pages, sampled detail pages
  and linked privacy/terms/legal pages using the descriptive research User-Agent
  `BursaryResearch/0.1 (+https://github.com/archanagaur175-glitch/bursary; scholarship source research)`. No
  login, paywall, CAPTCHA, search endpoint or form was used, redirects were followed manually, and requests to the
  same host were spaced ~1.3 s apart. Blocked hosts (403/412/429/challenges) were **not** bypassed.
- Stages: (1) 43 national portal/agency seeds (robots + home); (2) 38 portal entry pages; (3) 26 portals with
  robots + legal/terms + listing pages; (4) a 221-host university scan (robots + home for all, listings and at
  most **2 sampled detail pages** per host where linked); (5) deep dives on the seven strongest portal candidates;
  (6) verification re-fetches; (7) focused checks on CSCUK, Chevening, Study in Taiwan and Study in Korea.
- Observed "yield" below counts links/articles/programme panels seen during research, **not** final awards. The
  extractor still requires a stated eligibility level and a stated value (numeric amount with currency or verbatim
  `value_text`), attaches verbatim evidence to every non-null field, leaves silent fields `null` and drops pages
  that fail those rules. A sample of at most two detail pages per university host is a feasibility signal only.
- Global conditions for every approved host:
  - Collect factual fields only, with attribution and a link to the source page; do not copy images, logos,
    multimedia, program code or long page text, and do not imply endorsement.
  - Crawl same-host entry/detail pages only. External, third-party or aggregator links (including provider
    announcements relayed by a government portal and external scholarship directories) are **leads only** and
    need their own robots/ToS sign-off.
  - Honour every `Disallow` and `Allow` rule (including query/facet disallows) and wait at least 1 s per host, or
    the host's larger `Crawl-delay` if any.
  - If a source later adds an anti-bot prohibition, unclear terms or a block, stop using that host and raise a
    change request.

## Wave 1 — recommended global hosts (pending sign-off)

All four recommendations require explicit human approval of the host and its conditions before enablement, and an
enable-time robots.txt/terms re-check with `BursaryBot/0.1`. G-03 and G-04 are **conditional** on the human
accepting the specific terms noted.

| ID | Host | Entry URL(s) | robots.txt findings (fetched 2026-12-23) | ToS / reuse findings, observed yield and recommendation |
| --- | --- | --- | --- | --- |
| G-01 | `internationalscholarships.dhet.gov.za` (South Africa Department of Higher Education and Training, national portal) | https://internationalscholarships.dhet.gov.za/index.php/scholarships<br>degree/category listings: `/index.php/scholarships/undergraduate-scholarships`, `/masters-scholarships`, `/phd-doctoral`, `/postdoc-research-opportunities`, `/short-term-mobility-and-exchanges`, `/partial-scholarships` | 200. Single `User-agent: *` group: `Crawl-delay: 1`, 15 `Disallow` (Joomla defaults), no bot-specific groups, no `Content-Signal`. Entry and category listings are allowed. | Terms `https://internationalscholarships.dhet.gov.za/index.php/about-us/terms-and-conditions` 200 (11,859 chars; "Last updated: December 09, 2021"; standard template — no scraping/automation or content-reuse prohibition found; only keyword hit "modify" in boilerplate). Privacy 200 (8,404 chars). 10 distinct current award articles observed across listings (IDs 373, 383–390, 392), several with stated values and deadlines: RESCO (`€1,400` per month for 24 months; February 2027), Ruth First (`£530` per month for 12 months; accommodation ~`£980` per month; 1 March 2027), China 2027/28 (15 January 2027), QECS (13 January 2027), Japan/TMU (8 January 2027), Switzerland MEIG (15 Nov 2026 closed / 20 Dec 2026 / 15 Feb 2027), Mauritius duration table. **Recommend** with conditions: DHET relays both DHET-administered calls and third-party provider announcements, so collect factual fields with attribution and same-host only; external/provider links are leads only; 1 s; pages lacking a stated level or value will be skipped honestly. |
| G-02 | `oead.at` (Austria OeAD — Agency for Education and Internationalisation) | https://oead.at/en/the-oead/our-programmes-from-a-to-z<br>https://oead.at/en/study-research-teaching/overview-grants-and-scholarships | 200. `User-agent: *` allows `/` with `Disallow: /typo3/`, `/typo3conf/` and narrow allows (`/typo3conf/ext/`, `/typo3temp/`, `/typo3/sysext/frontend/Resources/Public/*`); 28 bot-specific groups (named crawlers disallowed; `BursaryBot` not listed); no `Crawl-delay`, no `Content-Signal`. | Imprint `https://oead.at/en/imprint-en` 200 (14,441 chars): "The publication of excerpts of the OeAD website is generally permitted, provided that the source is acknowledged (© OeAD)." Permission excludes multimedia content (sound recordings, images, videos, graphics, program code); use of such content on other websites/media needs the media owner's prior written permission; "Direct access to OeAD databases via external websites is only permitted with the OeAD's express permission." Privacy 200. A–Z page has 65 `id="cNNNN"` panels / 36 distinct hash targets (67 anchors; 77 same-host links) and overview 17,281 chars; observed award panels state amounts, levels and closing dates (e.g. "Scholarship sum: 715 euros per month", "funding amounts are up to EUR 50,000.- per project"), though many entries may lack a stated level or value. **Recommend** with conditions: factual excerpts only with `© OeAD` attribution and a link to the source page; no multimedia, framing or database/query access; same-host only; 1 s; external `grants.at` links are leads only. |
| G-03 | `www.educanada.ca` (Global Affairs Canada / EduCanada) | https://www.educanada.ca/scholarships-bourses/non_can/index.aspx?lang=eng | 200. Single `User-agent: *` group: 9 `Disallow` (`/*_draft/`, `/500.aspx`, `/404.aspx`, `/styles/`, `/includes/`, `/bin/`, `/assets/`, `wbdisable=true`, `wbdisable=false`); entry allowed; no `Crawl-delay`, no `Content-Signal`. | Terms `https://www.educanada.ca/notices-avis.aspx?lang=eng` (title "Copyright and permission to use") returned 200 (22,534 chars) during stage 3, but stage-6 and stage-7 re-fetches timed out (`UND_ERR_CONNECT_TIMEOUT`), so the wording was **not captured or reviewed**. 6 programme pages observed; signals on 3 including ELAP (`$8,600` for 4 months), SEP (`$10,200` for 4 months), SEED-2 ("College / undergraduate (8 months) $15,900"; graduate `$10,200` for 4 months) and closing dates in 2026; other pages (BCDI 2030/OAS) sparse. **Conditional — do not enable until** the human approves Canada's "Copyright and permission to use" wording after it is fetched and reviewed at enable time; global conditions apply; expected yield is modest (few programmes). |
| G-04 | `cscuk.fcdo.gov.uk` (Commonwealth Scholarship Commission in the UK, FCDO) | https://cscuk.fcdo.gov.uk/about-us/scholarships-and-fellowships/<br>https://cscuk.fcdo.gov.uk/scholarships-filter-search/ | 200. `User-agent: *` with empty `Disallow:` (allow all) plus sitemap; no bot-specific groups, no `Crawl-delay`, no `Content-Signal`. Entry and filter page allowed. | Copyright notice `https://cscuk.fcdo.gov.uk/copyright-notice/` 200 (5,364 chars): "This site and all information therein is copyright of the Commonwealth Scholarship Commission in the United Kingdom, except for material provided by other organisations, where copyright ownership is indicated. All rights reserved." No anti-bot/crawling clause found. Hub carries 7 scholarship/programme detail links (Master's, PhD, Shared, Professional Fellowships, Startup Fellowship, time-limited programmes); detail pages observed with stated values and levels (`£1,712 per month`, `£2,000 per month`, `£622 per month`, tuition fees, airfare; Master's/PhD) and closing-date wording (some pages say the current cycle is closed). **Conditional:** approve only if the human accepts the standard all-rights-reserved notice under factual-fields-only use — brief verbatim evidence snippets, attribution and a source link, no bulk republishing — with 1 s. If not accepted, exclude. |

## Excluded — reuse prohibited

| Host | robots.txt | ToS finding | Decision |
| --- | --- | --- | --- |
| `www.studyintaiwan.org` (FICHET / Study in Taiwan) | 200; `User-agent: *` `Allow: /` | `https://www.studyintaiwan.org/copyrights` states FICHET content is protected by copyright and may not be transmitted, altered, reproduced, modified or distributed for any purpose without prior written authorization, citing civil and criminal liability. | **Exclude** (do not enable without written permission or a terms change). |

## Accessible but deferred / low yield (not recommended now)

None of these hosts is approved by this document. Each needs its own terms/robots review and human sign-off
before any future enablement.

| Host | robots.txt (2026-12-23) | Terms/access findings and observed yield | Disposition |
| --- | --- | --- | --- |
| `www.chevening.org` | 200; `/wp-admin/` disallowed, `Allow: /wp-admin/admin-ajax.php`; `AhrefsBot` group has `Crawl-delay: 10` (not `*`) | Hub + subpages 200; no general site reuse ToS found (`privacy-policy` 404; `terms-and-conditions` is the bilateral award conduct terms). Mostly programme guidance; no award list with amounts observed. | Defer; low yield; legal ambiguity |
| `www.studyinkorea.go.kr` | 200; `Allow: /`, `Disallow: /Sims/`; sitemap | GKS hub `/en/plan/scholarship.do` 200 (34,915 chars) with Korean legal/privacy links; `en/etc/privacy.do` 404; no general reuse ToS captured. Low observed yield in research sample. | Defer; needs terms review |
| `www.studyinjapan.go.jp` | 404 (no rules served) | MEXT/JASSO/other scholarship pages reachable (2–10.5k chars); policies page 200. No robots rules served. | Defer; review rules/terms before any use |
| `www.jasso.go.jp` | 200; allow all | Japanese-language pages ~2k chars; low English yield. | Defer |
| `si.se` | **403** (robots forbidden) | Page `/en/apply/scholarships/` is 200, but robots.txt is inaccessible. | Do not fetch; defer |
| `www.studyinbelgium.be` | 200; 1 s; 35 `Disallow`, 22 `Allow` | Grants listing pages and privacy policy 200; no general reuse ToS found. Sampled detail main content only ~495–725 chars and no money sentences (0 of 6 sampled pages); eligibility/level sometimes stated. | Defer; low yield |
| `www.nrf.ac.za` | 200; 1 s; 1 `Disallow` (`/wp-admin/`) | Disclaimer, legal policy, privacy 200. Funding/2026–2027 call pages state levels, eligibility and deadlines, but no amount/value sentences observed (0 of 7 pages). | Defer; no stated value observed |
| `nawa.gov.pl` | 200; 1 s; 14 `Disallow` | Two large pages (30–31k chars) reference calls/PDFs; no money sentence observed. | Defer; low yield |
| `scholarships.gov.in` (India NSP) | 404 (no rules served) | Listing 200 (16,906 chars), terms/copyright/disclaimer 200; dynamic national portal/PDF/domestic-focused; no amount/deadline signal in sample. | Defer; not recommended |
| `www.campusfrance.org` | 200; 1 s; 35 `Disallow` | CGU and legal notices 200; `/fr/bourses-etudiants-etrangers` (13,109 chars) and Eiffel page (11,100 chars); directory recommendation points to external `campusbourses.campusfrance.org` (lead only). | Defer; needs external-directory separation |
| `www.studyaustralia.gov.au` | 200; 1 s; empty `Disallow` | Portal scholarships page 200 (10,192 chars); disclaimer/privacy links lead to `www.austrade.gov.au` (fetch ERR). | Defer; low yield/terms unverified |
| `www.studyaustria.at` | 301 redirect (robots target followed) | Hub 13,544 chars; leads to `grants.at`/OeAD programmes. | Defer; alias/lead to OeAD |
| `grants.at` | 200; 1 s; `User-agent: *` 2 `Disallow` (plus 28 bot-specific groups, 30 disallow rules total); sitemap | Sitemap/technical-information pages only (155–4,087 chars); privacy/imprint paths 404; no programme content observed. | Defer; lead to OeAD |
| `www.studyinfinland.fi` | 200; 1 s; 35 `Disallow` | Bachelor/master and doctoral funding pages 200 (2.7–3.4k chars); sparse detail links. | Defer; low yield |
| `www.studyinnl.org` | 200; 1 s; 25 `Disallow` | Finances/scholarships pages 1.3–1.5k chars; copyright page 1,705 chars; lacks programme detail. | Defer; low yield |
| `www.studyinestonia.ee` | 200; 1 s; 33 `Disallow` | Scholarships pages 1.8–2.2k chars, privacy 200; sparse. | Defer; low yield |
| `www.studyinlatvia.lv` | 200; 1 s; empty `Disallow`, sitemap | Scholarships listing 21,470 chars; terms page only 793 chars (short; review needed). | Defer; terms review |
| `studyinslovenia.si` | 200; 1 s; empty `Disallow` | One funding page 5,258 chars; no separate terms located. | Defer; sparse |
| `www.studyincroatia.hr` | 200; 1 s; empty `Disallow` | Funding page 9,093 chars; content-disclaimer path 404. | Defer; terms unverified |
| `www.studyinromania.gov.ro` | 200; 1 s; 19 `Disallow` | Home/scholarships page is a ~2.2 MB dynamic page (7,405 chars in text extraction); not practical as configured. | Defer; dynamic/terms unclear |
| `www.studyinbulgaria.bg` | 200; 1 s; 1 `Disallow` (`/cgi-bin`) | Terms of service 200 (8,570 chars); home ~5.3k chars; sparse programme detail. | Defer; low yield |
| `www.studyinpoland.pl` | 404 (no rules served) | Home 8,584 chars; no scholarship rules/terms established. | Defer; robots/terms recheck |
| `www.educationinireland.com` | 200; 1 s; empty `Disallow` | Home 2,127 chars; sparse. | Defer; low yield |
| `hea.ie` | 200; 1 s; 1 `Disallow` | Researched student-finance programme path 404; home 9,393 chars. | Defer; path unavailable |
| `www.studyinswitzerland.plus` | 200; 1 s; 1 `Disallow` | Scholarships page 6,253 chars; no terms captured. | Defer; low yield |
| `www.turkiyeburslari.gov.tr` | 200; 1 s; empty `Disallow` | Scholarships-programmes page 2,339 chars; sparse. | Defer; low yield |
| `stipendiumhungaricum.hu` | 200; stage 1 seed | Home 5,900 chars; not deep-dived. | Defer; needs review |
| `www.studyindenmark.dk` | 200; 2 `Disallow` | Study-options page 847 chars; sparse. | Defer; low yield |
| `www.studyinnorway.no` | 200; 35 `Disallow` | Scholarships page 1,417 chars; sparse. | Defer; low yield |
| `www.studyinsweden.se` | 200; 1 `Disallow` | Scholarships page 1,518 chars; sparse. | Defer; low yield |
| `www.studyinczechia.cz` | 200 (stage 2 seed) | Home 469 chars (login/JS portal); no usable content captured. | Defer |
| `www.nuffic.nl` | 200; 19 `Disallow` | Researched English scholarship path 404. | Defer |
| `www.moe.gov.sg` | 200; empty `Disallow` | Awards/scholarships page 4,389 chars; mainly domestic awards. | Defer; scope mismatch |
| `www.anid.cl` | 200; 17 `Disallow` | Spanish-language contests page 5,310 chars; terms unverified. | Defer; language/terms review |
| `www.studyinmalaysia.my` | 200; 6 `Disallow` | Stage-1 seed; home 200. Not deep-dived. | Defer; needs research |
| `www.gov.br` | 200; 55 `Disallow` | Stage-1 seed; home 200. Not deep-dived. | Defer; needs research |
| `www.studyinaustria.at` (duplicate check) | 301 redirect | Lists OeAD programmes; use `oead.at` (G-02) if approved. | Defer; alias |

## Blocked or unavailable during research

These hosts did not provide usable robots.txt/page access to the research request (403/412/429, removal, timeout,
connection failure or JavaScript-only shell). No CAPTCHA or block was bypassed.

| Host | Result |
| --- | --- |
| `si.se` | robots.txt 403 Forbidden (do not bypass) |
| `www.campuschina.org` | robots.txt and home 412 |
| `www.csc.edu.cn` | robots.txt 200, home 412 |
| `www.studyinnewzealand.govt.nz` | 429 (rate-limited; no bypass) |
| `www.universitaly.it` | robots.txt/home 202 (challenge shell) |
| `www.hkdir.no` | robots.txt 404 (home 200); defer pending rules/terms |
| `www.studyinportugal.pt` | fetch failed (`ERR`) |
| `www.studyinitaly.esteri.it` | 404 on researched paths |
| `studyinlithuania.lt` | fetch failed |
| `www.austrade.gov.au` | fetch failed (`ERR`) |
| `www.studyinsingapore.edu.sg`, `www.studyinhongkong.hk`, `www.studyinduae.ae`, `hec.gov.pk`, `icetex.gov.co`, `www.studyinargentina.gob.ar` | fetch failed (`ERR`) |
| `www.ox.ac.uk`, `www.utoronto.ca`, `www.ualberta.ca`, `www.unimelb.edu.au`, `www.utas.edu.au`, `www.deakin.edu.au`, `www.latrobe.edu.au`, `www.griffith.edu.au`, `www.mq.edu.au`, `www.qut.edu.au`, `www.une.edu.au`, `www.otago.ac.nz`, `www.wgtn.ac.nz`, `www.aut.ac.nz`, `www.victoria.ac.nz`, `www.ku.edu.tr`, `www.unam.mx`, `www.utdt.edu`, `www.udesa.edu.ar` (university scan) | robots.txt 403; not advanced |

## University scan — feasibility signal only

- 221 university hosts were seeded across the UK, Europe, North America, Australia, New Zealand, Asia, Africa and
  Latin America. All got a robots.txt + home check; where links were found, the scan followed listings and fetched
  **at most 2 detail pages per host**. Results: robots.txt 200 for 149/221, home 200 for 164/221, both 200 for
  141/221, 63/221 had a listing with any detail candidate, 62/221 had at least one fetched detail page, and **25**
  hosts showed a money + level signal on a sampled detail page (24 with robots.txt 200; `www.kfupm.edu.sa` robots
  is 404). Terms/legal pages were not comprehensively reviewed for this scan.
- The 25 signal hosts (sampled signal only, not yield guarantees): `www.queensu.ca` (`Crawl-delay: 10`, 80
  disallow), `www.sfu.ca` (92), `www.unb.ca` (29), `www.anu.edu.au` (35), `www.uu.nl` (38), `www.massey.ac.nz`
  (1,236), `www.gla.ac.uk` (209), `www.nottingham.ac.uk` (71), `www.reading.ac.uk` (27), `www.mcgill.ca`
  (`Crawl-delay: 5`, 0), `www.dal.ca` (1), `www.umanitoba.ca` (35), `www.concordia.ca` (16), `www.mun.ca` (2),
  `www.rmit.edu.au` (8), `www.curtin.edu.au` (14), `www.canberra.edu.au` (35), `www.uow.edu.au` (3),
  `www.auckland.ac.nz` (0), `www.tudelft.nl` (7), `www.ntnu.edu` (64), `hkust.edu.hk` (34), `www.jnu.ac.in` (34),
  `www.kfupm.edu.sa` (robots 404), `www.mak.ac.ug` (34).
- Because two detail pages per host cannot tell an award count from an empty template, this scan is only a
  feasibility signal. A university wave would need per-host robots.txt/ToS research, larger polite samples and its
  own human sign-off before enablement. Several scanned hosts also carry `Content-Signal: search=yes, ai-train=no,
  use=reference` variants (recorded for future review; Bursary does not train models) and very large disallow
  lists (e.g. `www.massey.ac.nz` 1,236 rules), so arbitrary path discovery is unsafe without per-host path bounds.

## robots.txt edge cases to preserve

- `si.se` answers 403 for robots.txt; an unreachable robots.txt is not permission and the host is not crawled.
- `www.studyinjapan.go.jp` (404 robots.txt), `www.studyinpoland.pl` (404) and `www.hkdir.no` (404) serve no rules;
  treat them as unresolved, not as allow-all.
- `oead.at` and `grants.at` share a robots.txt where `User-agent: *` allows `/` except `/typo3/` and `/typo3conf/`
  (with narrow extension allows), and 28 bot-specific groups disallow named crawlers entirely; there is no
  `Crawl-delay`. `BursaryBot` is not among the named groups as observed.
- `www.chevening.org` puts `Crawl-delay: 10` only inside the `AhrefsBot` group; the wildcard group has no delay.
- `cscuk.fcdo.gov.uk` and `www.studyaustralia.gov.au` use an empty `Disallow:` under `User-agent: *` with a
  sitemap (allow all paths as served).
- `www.studyinkorea.go.kr` uses explicit `Allow: /` plus `Disallow: /Sims/`; `www.studyintaiwan.org` uses
  `Allow: /` but is excluded on copyright terms regardless.
- `www.educanada.ca` disallows `/*_draft/`, `/500.aspx`, `/404.aspx`, `/styles/`, `/includes/`, `/bin/`,
  `/assets/` and `wbdisable=true`/`false` (no `Allow` entries).
- `www.studyinbelgium.be` and `www.campusfrance.org` serve 35 Joomla-style disallow rules; `nawa.gov.pl` 14;
  `www.studyinestonia.ee` 33; `www.studyinfinland.fi` 35; `www.studyinnl.org` 25; `www.studyinromania.gov.ro`
  19; `www.nuffic.nl` 19; `www.anid.cl` 17; `www.gov.br` 55. Any future use must stay within verified allowed
  paths.
- `www.educanada.ca`, `www.nrf.ac.za`, `www.studyinbelgium.be` and several university hosts do not declare a
  `Crawl-delay`, so the ≥1 s global floor applies; if a host declares a larger delay, it overrides the floor.

## Coverage, yield honesty and next steps

- The four recommended Wave 1 hosts are not enough to close the gap: G-01 shows ~10 distinct articles (several
  already have struck deadlines and some will fail level/value evidence), G-02 has 65 panels across its A–Z page
  of which only some state money/levels/deadlines, G-03 has 6 programmes observed (some sparse), and G-04 has 7
  programme types (some time-limited or closed). Realistic Wave 1 yield is tens of awards, far below the **1,814**
  gap to the 2,000 target. Reaching 2,000 needs a much larger multi-host campaign (a study/recruitment and
  university wave across the 25 signal hosts and more universities, plus broader official provider coverage),
  with per-host robots/ToS research and explicit human sign-off under rule 5.
- No host is enabled in this research step: `GENERIC_HOST_CONFIGS` remains the 15 US configs,
  `sources.seed.yaml` remains 18 sources and the live catalogue remains 186. After any approval, each host must be
  enabled through a per-host config in `packages/pipeline/src/extract/generic/hosts/`, `GENERIC_HOST_CONFIGS`,
  and a `sources.seed.yaml` entry recording the `BursaryBot/0.1` enable-time robots.txt/terms re-check.

## Sign-off requested (pending)

- [ ] **G-01 `internationalscholarships.dhet.gov.za`** under the global conditions, specifically accepting that
      DHET relays third-party provider announcements and that only factual fields with attribution are collected
      (external/provider links are leads only), 1 s per host.
- [ ] **G-02 `oead.at`** with `© OeAD` source acknowledgement, excerpts only (no multimedia, framing or database
      access), same-host only, 1 s per host; `grants.at` links remain leads only.
- [ ] **G-03 `www.educanada.ca`** conditionally — approve only after Canada's "Copyright and permission to use"
      wording is fetched and accepted at enable time.
- [ ] **G-04 `cscuk.fcdo.gov.uk`** conditionally — explicitly accept the all-rights-reserved copyright notice for
      factual fields with attribution and brief verbatim evidence snippets only, 1 s per host.
- [ ] **Excluded host** `www.studyintaiwan.org` stays disabled; all deferred/blocked hosts stay disabled until
      separately researched and signed off.
- [ ] **Scope direction:** approve a further research pass for a university wave and broader official providers
      (needed to move toward 2,000), or set a different scope.
