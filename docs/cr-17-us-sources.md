# CR-17 — US source research: robots.txt and ToS findings

- **Status:** approved 2026-12-20 by `archanagaur175-glitch` — Wave 1 **US-01 … US-15** enabled after the
  enable-time robots.txt/terms re-check; excluded hosts remain disabled.
- **Scope:** CR-17 step 7 research on candidate US official sources, and step 8 enablement of the approved hosts.
- **Current state:** `GENERIC_HOST_CONFIGS` holds the 15 approved US host configs and
  `packages/pipeline/sources.seed.yaml` lists all 18 approved sources (the three original sources plus the 15 US
  hosts). The five excluded hosts stay omitted.

## Method

- One-off research on 2026-12-20 fetched each host's `/robots.txt`, entry pages, candidate detail links, and
  linked privacy/terms/legal pages using a descriptive one-off research User-Agent. No login, paywall,
  CAPTCHA, search endpoint or form was used, and no page was fetched more than once in the same second.
- Every candidate started **pending**. Before any host was enabled, `BursaryBot/0.1`
  (`+https://github.com/archanagaur175-glitch/bursary; scholarship verification`) re-fetched its robots.txt and
  terms pages; the enable-time result is recorded in `sources.seed.yaml` (see Enable-time re-check below).
- Observed "yield" below is the number of links seen during research, **not** a final award count. The
  extractor still requires a stated eligibility level and a stated value (numeric amount with currency or
  verbatim `value_text`), attaches verbatim evidence to every non-null field, leaves silent fields `null` and
  drops pages that fail those rules.
- Global conditions for every approved host:
  - Collect factual fields only, with attribution and a link to the source page; do not copy images, logos or
    long page text, and do not imply endorsement.
  - Crawl same-host entry/detail pages only. External, third-party or aggregator links (including scholarship
    portals and national-scholarship directories) are **leads only** and need their own robots/ToS sign-off.
  - Honour every `Disallow` and `Allow` rule, including query-string/facet disallows, and wait at least 1 s per
    host (or the host's larger `Crawl-delay`, if any).
  - If a source later adds an anti-bot prohibition, unclear terms or a block, stop using that host and raise a
    change request.

## Wave 1 — approved US sources (US-01 … US-15)

Approved **US-01 … US-15** on 2026-12-20 by `archanagaur175-glitch`, subject to the specific conditions in the
last column and the global conditions above. Hosts marked **conditional** have no general site ToS or have a
reuse condition the human explicitly accepted. All 15 entries were observed allowed by the fetched robots.txt; no
`Crawl-delay` or `Content-Signal` was present unless noted.

| ID | Host | Entry URL(s) | robots.txt findings (fetched 2026-12-20) | ToS / reuse findings, observed yield and recommendation |
| --- | --- | --- | --- | --- |
| US-01 | `www.nsf.gov` (US National Science Foundation, federal) | https://www.nsf.gov/funding/graduate-students<br>https://www.nsf.gov/funding/initiatives/grfp | 200. Single `User-agent: *` group: 55 `Disallow`, 18 `Allow`. Blocks `/search/`, `/form/*`, `/funding/opportunities?*`, `/funding/opps*`, `/awardsearch/*`, `/events?*`, `/careers/openings`, `/pubs/*` and related paths. Both entries are allowed. No `Crawl-delay`. | `https://www.nsf.gov/policies/digital`: externally produced material is used only with the copyright holder's permission; some assets are public domain or contractor-created, and copyrighted items are specifically identified. `https://www.nsf.gov/policies/privacy`: unauthorized attempts to upload or change information are prohibited (CFAA); no anti-bot/crawling clause. Entries link GRFP, CSGrad4US and related opportunities. **Recommend** with attribution/factual fields; skip specifically marked third-party copyrighted material. |
| US-02 | `www.energy.gov` (US Department of Energy, federal) | https://www.energy.gov/cmei/fuels/scholarships-internships-and-fellowships | 200. Single `User-agent: *` group: 35 `Disallow`, 22 `Allow` (Drupal/admin/search/user forms). Entry is allowed. No `Crawl-delay`. | `https://www.energy.gov/web-policies`: government information is public domain and may be freely distributed/copied with appropriate acknowledgement; third-party contributed/licensed material may be copyrighted and needs the owner's permission. One scholarships/internships/fellowships page observed; likely modest award yield. **Recommend** with attribution and factual fields; skip marked third-party material. |
| US-03 | `orise.orau.gov` (ORISE / ORAU, federal contractor) | https://orise.orau.gov/internships-fellowships/index.html | 200. Single `User-agent: *` group: 6 `Disallow` (`/connections/`, `/internships-fellowships/connect.html`, `/growth-sector/`, `/stem/spp/`, `/zintellect-files/`, `/k12/documents/student-academies/`). Entry is allowed. No `Crawl-delay`. | `https://www.orau.org/privacy-security.htm`: privacy/security notice; unauthorized attempts to circumvent security or use the system for other than intended purposes are prohibited; no general reuse license or anti-bot/crawling clause found. Internships/fellowships hub. Pages vary widely in what they state. **Recommend** with attribution/factual fields and strict level/value filtering; expect many pages to be dropped honestly. |
| US-04 | `hesc.ny.gov` (New York State Higher Education Services Corporation, state) | https://hesc.ny.gov/find-aid/nys-grants-scholarships | 200. Single `User-agent: *` group: 35 `Disallow`, 18 `Allow` (Drupal defaults plus `/financial-aid-navigator/*`). Entry is allowed. No `Crawl-delay`. | `https://hesc.ny.gov/about/policies-processes/terms-conditions`: access/use is subject to the terms; content belongs to HESC, the State of New York or another owner; "You may not distribute, modify, copy, transmit, use or reuse the content herein for commercial purposes, except with HESC's written permission." No explicit anti-bot clause found. 12+ same-host program links captured (TAP, Excelsior, Enhanced Tuition Award, Aid to Native Americans, Flight 3407, teacher incentive, MERIT, part-time TAP, child-welfare-worker incentive, etc.). **Conditional:** approve only if the human accepts noncommercial factual use with attribution/source link. |
| US-05 | `educate.iowa.gov` (Iowa Department of Education, state) | https://educate.iowa.gov/higher-ed/financial-aid<br>https://educate.iowa.gov/scholarships-grants | 200. Single `User-agent: *` group: 35 `Disallow`, 22 `Allow` (Drupal/admin/search/user defaults). Both entries are allowed. No `Crawl-delay`. | `https://www.iowa.gov/policies`: state privacy/copyright/link policies; no marketing databases or commercial use of collected data; no anti-bot/crawling clause found. `https://educate.iowa.gov/publications-disclaimer`: content is subject to change. Program links observed from the financial-aid and scholarships/grants entries. **Recommend** with attribution and factual fields. |
| US-06 | `wsac.wa.gov` (Washington Student Achievement Council, state) | https://wsac.wa.gov/financial-aid<br>https://wsac.wa.gov/sfa-overview | 200. Single `User-agent: *` group: 35 `Disallow`, 22 `Allow` (Drupal defaults). Both entries are allowed. No `Crawl-delay`. | No general site terms-of-use page located; only an applicant privacy statement (`https://wsac.wa.gov/statement-2025-01-29-financial-aid-applicant-privacy`) was found. No anti-bot clause found. State aid program pages observed; yield not counted. **Conditional:** approve only if the human accepts factual fields with attribution where no general reuse terms exist. |
| US-07 | `sp.ache.edu` (Alabama Commission on Higher Education, state) | https://sp.ache.edu/student-financial-aid/ | 200. Single `User-agent: *` group: 6 `Disallow` (WooCommerce logs/uploads/transients, `*?add-to-cart=`, `/wp-admin/`), 1 `Allow`. Entry is allowed. No `Crawl-delay`. | `https://ache.edu/disclaimer/`: "You may print, reproduce, and use the information in reports, retrieve publications, images or files containing data from the ACHE web site provided that you do not misrepresent the accuracy of the information." `https://sp.ache.edu/student-financial-aid-terms/` is student-aid terms, not a site ToS. 4 program links observed. **Recommend** with attribution, factual fields and no misrepresentation. |
| US-08 | `losfa.laregents.edu` (Louisiana Office of Student Financial Assistance, state; `mylosfa.la.gov` redirects here) | https://losfa.laregents.edu/paying-for-college/scholarships-grants/ | 200. Single `User-agent: *` group: 1 `Disallow` (`/wp-admin/`), 1 `Allow`. Entry is allowed. No `Crawl-delay`. | No general site terms page located; only an accessibility statement was found. No anti-bot clause found. 12+ same-host links captured (TOPS, GO Grant, Geaux Teach, Chafee, etc.). **Conditional:** approve only if the human accepts factual fields with attribution where no general reuse terms exist. |
| US-09 | `mhec.maryland.gov` (Maryland Higher Education Commission, state) | https://mhec.maryland.gov/preparing/Pages/FinancialAid/descriptions.aspx | 200. Single `User-agent: *` group: 3 `Disallow` (`/_vti_bin/`, `/_layouts/`, `/_catalogs/`), 0 `Allow`. Entry is allowed. No `Crawl-delay`. | `https://mhec.maryland.gov/Pages/privacy.aspx` is a minimal privacy statement; no general reuse terms or anti-bot clause found. Many program links on the descriptions page; yield not counted. **Recommend** with attribution and factual fields. |
| US-10 | `nextsteps.idaho.gov` (Next Steps Idaho, state) | https://nextsteps.idaho.gov/scholarship-idaho | 200. Single `User-agent: *` group: 8 `Disallow` (query facets: `/?type=`, `/?audience=`, `/?event_format=`, `/?page=`, `/?sort=`, `/?callback=`, `/?category=`, `?tag=`), 1 `Allow`. Entry is allowed. No `Crawl-delay`. | `https://nextsteps.idaho.gov/terms`, `https://nextsteps.idaho.gov/privacy-policy` and `https://www.idaho.gov/about-us/legal-notices/`: account, privacy/logging and DMCA terms; no anti-bot/crawling clause found. Page links a Scholarship Idaho listing; state programs on the same host are usable, while external/aggregator links are leads only. **Recommend** same-host state programs only; never crawl the disallowed query URLs. |
| US-11 | `www.cfwv.com` (College Foundation of West Virginia; WV HEPC / WV GEAR UP, state-affiliated) | https://www.cfwv.com/financial-aid/ | 200. Single `User-agent: *` group with empty `Disallow:` (effectively allow all). No `Crawl-delay`. | `https://www.cfwv.com/terms-of-service/` (effective 2026-11-10): site use, electronic-messaging/abuse terms and standard all-rights-reserved notice; no anti-bot/crawling clause found. Privacy policy also linked. 12+ WV program links captured (Promise, WV Higher Education Grant, WV Invests, Underwood-Smith Teaching Scholars, WV STEM Scholarship, etc.). **Recommend** with attribution and factual fields only. |
| US-12 | `scholarships.berkeley.edu` (UC Berkeley OURS national scholarships, university) | https://scholarships.berkeley.edu/scholarships/ | 200. Single `User-agent: *` group: 1 `Disallow` (`/wp-admin/`), 1 `Allow`. Entry is allowed. No `Crawl-delay`. | UC Berkeley Office of Ethics, Risk and Compliance privacy statement (linked from `berkeley.edu`; the site's own `/privacy-policy/` returned 404) has no anti-bot/crawling clause; no site-specific reuse ToS located. National scholarships list links 12+ named awards (Astronaut, Beinecke, Boren, Churchill, David-Weill, Gaither, etc.). Some links may be external: **leads only** unless the destination is same-host and separately allowed. **Recommend** with attribution/factual fields and same-host-only extraction. |
| US-13 | `osfa.uga.edu` (University of Georgia Office of Student Financial Aid, university) | https://osfa.uga.edu/types-of-aid/undergraduate/scholarships/ | 200. Single `User-agent: *` group with empty `Disallow:` (allow all) and a sitemap. Entry is allowed. No `Crawl-delay`. | No general site ToS located; `https://osfa.uga.edu/resources/important-terms/` is a financial-aid glossary, not site terms; privacy links only; no anti-bot clause found. 12+ links observed (Georgia Access, For Georgia/For Generations, Georgia Commitment, HERO, REACH, HOPE & Zell Miller, National Merit, etc.). **Recommend** with attribution/factual fields and same-host-only extraction; external links are leads only. |
| US-14 | `onestop.utk.edu` (University of Tennessee, Knoxville One Stop, university) | https://onestop.utk.edu/scholarships-financial-aid/scholarships/ | 200. Single `User-agent: *` group with empty `Disallow:` (allow all) and a sitemap. Entry is allowed. No `Crawl-delay`. | `https://www.utk.edu/privacy-notice` is a privacy notice; no general reuse ToS or anti-bot clause located. 12+ links observed (Chancellor's, Distinguished Tennessean, Global Ambassador, HOPE, In-State/International Volunteer, competitive list, etc.). **Recommend** with attribution/factual fields and same-host-only extraction; external links are leads only. |
| US-15 | `financialaid.utah.edu` (University of Utah Financial Aid, university) | https://financialaid.utah.edu/types-of-aid/scholarships/index.php<br>linked freshman, transfer and current-student pages | 200. Single `User-agent: *` group: 2 `Disallow` (`/_analytics/`, `/_archive/`), 0 `Allow`. Entry and linked scholarship pages are allowed. No `Crawl-delay`. | `https://www.utah.edu/disclaimer/` and university privacy information: disclaimers/DMCA, no anti-bot/crawling clause found; no general reuse license located. Freshman page has 12+ links (President John R. Park, Provost's, Bonneville, Red Rock, Great Salt Lake, Lone Star, etc.), plus transfer/current pages. **Recommend** with attribution/factual fields. |

## Enable-time re-check (2026-12-20)

After the human approved US-01 … US-15 under the global conditions and the specific conditions above (including
the noncommercial condition for US-04 and the privacy-only/no-general-ToS findings for US-03, US-06, US-08,
US-09, US-12, US-13, US-14 and US-15), `BursaryBot/0.1` re-fetched each approved host's robots.txt, entry page
and the terms/privacy pages recorded in `sources.seed.yaml` on 2026-12-20. The full findings are recorded as each
source's `robots_findings` and `tos_findings` in that file; the key results:

- All 15 `robots.txt` files answered HTTP 200 with the same rules researched, no new anti-bot prohibition and no
  `Content-Signal`. `osfa.uga.edu` and `onestop.utk.edu` again served the orphan `Crawl-delay: 10` before
  `User-agent: *`, so both sources record `rate_limit_ms: 10000`; every other US source records 1,000 ms.
- US-05 Iowa's researched `https://educate.iowa.gov/scholarships-grants` returned HTTP 404 on the enable-time
  check. The real same-host hub `https://educate.iowa.gov/higher-ed/financial-aid/scholarships-grants` returned
  HTTP 200 and is the recorded `base_url` and discovery entry.
- The 15 host configs live in `packages/pipeline/src/extract/generic/hosts/` (one per host, config ids `us-*`)
  and are routed through `GENERIC_HOST_CONFIGS`. Each config bounds discovery and extraction to path rules and
  same-host links; aggregator and external links stay leads only.
- The five excluded hosts (`vsac.org`, `iie.org`, `us.fulbrightonline.org`, `uconn.edu`,
  `fulbrightprogram.org`) remain omitted from the registry and disabled.

## Wave 2 — accessible but deferred

These hosts answered robots.txt and page requests in research and could be considered after Wave 1, but were
not recommended in this sign-off round because of missing/unclear terms, weak scholarship yield, a portal, a
large `Crawl-delay`, or an auxiliary site being a better source. None is approved by this document.

### Federal (no clear scholarship list found)

| Host | robots.txt | Terms/access findings | Disposition |
| --- | --- | --- | --- |
| `www.epa.gov` | 200; 28 `Disallow`, 27 `Allow` (Drupal/search/user blocks) | EPA disclaimers: public-domain-style federal content, but commercial use may be protected and unauthorized access is prohibited; no anti-bot clause found | Defer; no clear scholarship list found |
| `www.nasa.gov` | 200; `User-agent: *` allows `/`; `usasearch` has `Crawl-delay: 1` | Privacy/notices; no anti-bot clause found | Defer; no scholarship list found |
| `www.nist.gov` | 200; 44 `Disallow`, 18 `Allow` (Drupal/search/facet blocks) | Copyright notice permits copying/distribution except marked copyrighted material | Defer; no clear list found |
| `www.bia.gov` | 200; 35 `Disallow`, 22 `Allow` (Drupal defaults) | Disclaimer; no anti-bot clause found | Defer; no list found |
| `www.dol.gov` | 200; 34 `Disallow`, 18 `Allow` (Drupal defaults) | Public-domain-style policies; no anti-bot clause found | Defer; no list found |

### State and state-affiliated

| Host | robots.txt | Terms/access findings | Disposition |
| --- | --- | --- | --- |
| `ccpe.nebraska.gov` | 200; 35 `Disallow`, 22 `Allow` | `/financial-aid` showed 6 programs; nebraska.gov policies fetch failed; recheck required | Candidate for a later wave after legal recheck |
| `adhe.edu` | 404 (no rules served) | Thin page; legal/reuse terms unclear | Defer |
| `www.pheaa.org` | 200; 9 `Disallow` including `/documents/` and `/*.pdf$`/Office-document patterns; 0 `Allow` | Minimal privacy information; no scholarship list found | Defer |
| `osse.dc.gov` | 200; 34 `Disallow`, 18 `Allow` (Drupal defaults) | Entry 200 with 5 links including DCTAG; terms/privacy pages returned 403 to the research UA | Defer for legal review |
| `boardofed.idaho.gov` | 200; 1 `Disallow` (`/wp-admin/`), 1 `Allow` | Next Steps Idaho carries the state programs; no separate scholarship list found | Defer |
| `sdbor.edu` | 200; raw file has `Crawl-delay: 10` before `User-agent: *` and empty `Disallow:` plus sitemap | No scholarship list found; privacy only | Defer; if ever used, adopt 10 s per host |
| `okhighered.org` | 200; `User-agent: *` has `Crawl-delay: 12`, 16 `Disallow`, 1 `Allow`; many bot-specific groups | No clear higher-ed scholarship list found | Defer |
| `www.ncseaa.edu` | 200; `User-agent: *` has `Crawl-delay: 10`, 57 `Disallow`, 16 `Allow`; 40+ bot groups | Only a K–12 Opportunity Scholarship was found; not a higher-ed list | Defer |
| `www.wvhepc.edu` | 200; only `SMTBot` disallow `/`; no `User-agent: *` group | Site lacks a scholarship list; CFWV carries the WV programs | Defer; use CFWV (US-11) instead |
| `portal.ct.gov` | 200; multiple groups combining `Allow: /` with a separate 39-`Disallow` `*` group and bot groups | No scholarship entry path found; standard state disclaimer | Defer |
| `hed.nm.gov` | 200; only `Amazonbot`, `GPTBot` (`Crawl-delay: 10`) and `PetalBot` groups; no `*` group | No scholarship list found | Defer |
| `mus.edu` | 200; 4 `Disallow`, 0 `Allow` | No scholarship links on home page | Defer |
| `kansasregents.gov` | 200; `User-agent: *` has `Crawl-delay: 60`, 9 `Disallow`, 5 `Allow` | Delay is incompatible with large polite batches | Defer |
| `highered.texas.gov`, `www.hesaa.org`, `highered.ohio.gov`, `oregonstudentaid.gov` | 404 (no rules served) | No robots rules; legal/reuse terms not established | Defer; recheck robots and terms before any use |
| `education.delaware.gov` | 200; `Allow: /` plus `Content-Signal: search=yes,ai-train=no,use=reference`; 31 bot-specific groups disallow training bots | Entry returned 403 Cloudflare during research | Blocked for now; do not bypass |
| `heab.state.wi.us` | 200, 12 KB, no groups parsed | Earlier fetch failed; terms unclear | Blocked/unclear |

### Universities (second wave or conditional)

| Host | robots.txt | Terms/access findings | Disposition |
| --- | --- | --- | --- |
| `www.sfa.ufl.edu` | 200; `/wp-admin/` disallowed, 1 `Allow` | Scholarships and academic-scholarships pages observed (Bright Futures, Metta Heathcote etc.); UF privacy policy only; no anti-bot clause found | Best second-wave university candidate after Wave 1 |
| `financialaid.uoregon.edu` | 200; 35 `Disallow`, 22 `Allow` (Drupal defaults) | ~10+ programs observed; no general terms found (`uoregon.edu/privacy` 404) | Conditional second wave; factual fields only |
| `www.purdue.edu` | 200; `User-agent: *` has `Crawl-delay: 3`, 64 `Disallow`, 0 `Allow` (mostly `/vet/*`, `/discoverypark/*`) | Scholarships path allowed; privacy notice only | Second wave conditional; adopt 3 s delay |
| `financialaid.berkeley.edu` | 200; 2 `Disallow` (`/wp-json/`, `/?rest_route=`) | Mostly general aid; privacy only | Defer/second wave |
| `financialaid.fsu.edu` | 200; 21 `Disallow`, 18 `Allow` (Drupal defaults) | Scholarship pages; copyright/privacy only | Defer/second wave |
| `financialaid.arizona.edu` | 200; 35 `Disallow`, 22 `Allow` (Drupal defaults) | General scholarships; generic copyright/DMCA | Defer/second wave |
| `financialaid.umd.edu` | 200; 35 `Disallow`, 22 `Allow` (Drupal defaults) | No direct list on home; `www.umd.edu` robots also blocks GPTBot/PerplexityBot `/` while `*` blocks cpresources/vendor/.env/cache | Defer; review AI-bot rules and find same-host detail list |
| `www.washington.edu` | 200; 3 `Disallow` (`/?s=*`, `/search/`, `/graduation/?s=*`) | Terms assert UW/third-party ownership and prohibit violating rights via downloading/transmitting/using the site | Conditional legal review |
| `afford.ua.edu` | 200; `/wp-admin/` disallowed, 1 `Allow` | Audience scholarship pages; UA copyright requires written permission for commercial or unofficial use | Conditional legal review; likely exclude unless permission |
| `tuition.asu.edu` | 200; 21 `Disallow`, 18 `Allow` (Drupal defaults) | Scholarships mostly aid categories; ASU terms prohibit commercial/private use and unauthorized storing/copying of protected data | Conditional legal review |
| `onestop.utexas.edu` + `utexas.scholarships.ngwebsolutions.com` | Onestop: `/xmlrpc.php` only disallowed; portal disallows `ScriptResource.axd`/`WebResource.axd` | Dynamic scholarship portal; UT site policies sparse | Defer; portal needs separate review |
| `sfa.osu.edu` | 200; `Allow: /` | Home links Scholarship Universe portal (third-party/dynamic) | Defer; portal needs separate review |
| `aggie.tamu.edu` | 404 | Dynamic page; no static same-host scholarship links observed | Defer |
| `scarlethub.rutgers.edu` | 200; empty `Disallow:` plus sitemap | Few links; privacy only | Low yield; defer |
| `financialaid.ku.edu` | 200; 35 `Disallow`, 22 `Allow` (Drupal defaults) | Merit/additional pages have few links; policy link is a nondiscrimination page | Low yield; defer |
| `financialaid.unl.edu` | 200; 31 `Disallow`, 18 `Allow` | Few scholarship/external/fellowship links; Nebraska privacy | Low yield; defer |
| `www.lsu.edu` | 200; 8 `Disallow` plus `SemrushBot` `/` (wildcard blocks bookmgr/cgi/hod/reports) | Sparse scholarship links; privacy only | Low yield; defer |
| `finaid.vt.edu` | robots fetch 404 at redirected `/content/dam/...` | Guides/categories; VT privacy and acceptable-use policies, no anti-bot clause found | Defer pending robots/terms recheck |
| `financialaid.uiowa.edu` | 200; `Allow: /`, `Crawl-delay: 1`, 30 `Disallow`, 18 `Allow`; `Content-Signal: search=yes,ai-train=no,use=reference` | Scholarships sparse; privacy/about-site only | Defer; record `ai-train=no` for human review |
| `financialaid.pitt.edu` | 200; `/TSPD/`, `/wp-admin/` disallowed | No clear list; privacy | Low yield; defer |
| `finaid.msu.edu` | 200; 9 `Disallow` including `/about`, references/internal and spad | Sparse terms | Defer |
| `financialaid.wisc.edu` | 200; `/wp-admin/` disallowed, 1 `Allow` | Sparse list; privacy only | Low yield; defer |
| `www.ucf.edu` | 200; 6 `Disallow` plus a `facebookexternalhit` allow group | Scholarship path not located | Defer |
| `www.psu.edu` | 200; ~458 `Disallow` (including `/legal-statements`, many `/costs-aid/forms/*`, search/API and some campuses); separate AI-bot allow groups | `/costs-aid/types-of-aid/scholarships` allowed but legal statements page sparse | Defer; robots surface is complex |

## Excluded — do not enable without written permission or a terms change

| Host | robots.txt | ToS finding | Decision |
| --- | --- | --- | --- |
| `www.vsac.org` | 200; 35 `Disallow`, 22 `Allow` (Drupal defaults) | `https://www.vsac.org/terms-of-use` prohibits using "any automated procedure to gather information or data from the website by means of what is commonly called a 'bot' or otherwise", and duplicating/copying/exploiting the site or contents for commercial purposes | **Exclude** |
| `www.iie.org` | 200; 1 `Disallow` (`/?s=`) | `https://www.iie.org/terms-and-conditions/` says "You may not use spiders, robots, data mining techniques or other automated devices or programs to catalog, download or otherwise reproduce, store, analyze or distribute content available on IIE Websites", and limits materials to personal/institutional noncommercial use | **Exclude** |
| `us.fulbrightonline.org` | 200; 16 `Disallow`, 0 `Allow` (Joomla defaults) | Subject to the IIE Terms and Conditions above, which prohibit automated devices | **Exclude** |
| `uconn.edu` (including candidate `financialaid.uconn.edu`) | 200; 7 `Disallow`, 1 `Allow` | `https://uconn.edu/disclaimers-privacy-copyright/` states "Permission is required to copy, download, or use any text, photographs, or image files." | **Exclude** unless written permission is obtained |
| `fulbrightprogram.org` | 200; 12 `Disallow`, 2 `Allow`; `Content-Signal: search=yes, ai-input=yes, ai-train=no` | Terms/privacy URLs returned 404; ownership/reuse terms unclear | **Exclude/defer pending formal terms** |

## Blocked or unavailable during research

These hosts did not provide usable robots.txt/page access to the research request (403, timeout, connection
failure, removed path or bot challenge). No CAPTCHA or block was bypassed.

### Federal

| Host | Result |
| --- | --- |
| `www.state.gov` | robots.txt 403 (copyright page otherwise public domain) |
| `studentaid.gov` | timeout on re-check; page previously 403 |
| `www.noaa.gov` | robots.txt 200 (Drupal default), entry page 403 |
| `www.usda.gov` | robots.txt 403 |
| `ihs.gov` | fetch failed |
| `americorps.gov` | robots.txt 403 |
| `www.ed.gov` | robots.txt 403 |
| `intern.nasa.gov` | robots.txt 403 |
| `etap.nsf.gov` | robots.txt disallows `/` |
| `www.nih.gov` | robots.txt 403 |

### State and state-affiliated

| Host | Result |
| --- | --- |
| `www.tn.gov` | fetch failed |
| `www.michigan.gov` | 403 |
| `www.che.sc.gov` | 403 |
| `cdhe.colorado.gov` | 403 |
| `csac.ca.gov` | 403 |
| `acpe.alaska.gov` | 403 |
| `isac.org` | 403 |
| `nshe.nevada.edu` | timeout |
| `www.scv.virginia.gov`, `in.gov`, `mass.edu`, `osfa.mass.edu` | fetch failed |
| `dhewd.mo.gov` | robots.txt 200, homepage 403 |
| `ushe.edu` | robots.txt 200, homepage 503 |
| `www.okstate.edu` | robots.txt 403 |
| `www.ou.edu` | robots.txt 200, `/finaid` 404 |
| `ohe.mn.gov` | robots.txt 200 (Drupal), entry returned a "Quick security check" bot challenge; do not bypass |

### Universities

| Host | Result |
| --- | --- |
| `finaid.umich.edu` | robots.txt 200 (Drupal default), page 403 Cloudflare |
| `financialaid.virginia.edu`, `sfs.virginia.edu` | robots.txt 403 |
| `studentaid.unc.edu` | robots.txt 200 (large bot-group file), page 403 "Checking connection" |
| `financialaid.ucf.edu`, `financialaid.iu.edu`, `financialaid.olemiss.edu`, `financialaid.ncsu.edu` | fetch failed |

## robots.txt edge cases to preserve

- `www.cfwv.com`, `osfa.uga.edu` and `onestop.utk.edu` serve an empty `Disallow:` under `User-agent: *`,
  which allows all paths. Their terms still limit reuse to factual attested fields.
- `sdbor.edu` serves `Crawl-delay: 10` before `User-agent: *`, then an empty `Disallow:`. If it is ever
  considered, the 10 s delay applies.
- `hed.nm.gov` and `www.wvhepc.edu` serve no `User-agent: *` group (only bot-specific groups); do not treat
  that as general permission.
- `portal.ct.gov` combines an `Allow: /` group with a separate 39-`Disallow` group and bot-specific groups.
- `financialaid.uiowa.edu`, `education.delaware.gov` and `fulbrightprogram.org` carry
  `Content-Signal: … ai-train=no`. Bursary does not train models, but the signal is recorded for review; two of
  those hosts are deferred/blocked and the third is excluded pending terms.
- `www.psu.edu` has roughly 458 `Disallow` rules; any future use must be scoped to verified allowed paths.

## Sign-off recorded (2026-12-20)

The human approved Wave 1 **US-01 … US-15** subject to the conditions above. Approved by
`archanagaur175-glitch`; enabled in `sources.seed.yaml` after the enable-time re-check:

- [x] **US-01 … US-15** under the global conditions (factual fields, attribution/source link, same-host only,
      robots and ≥1 s per host).
- [x] **Noncommercial condition:** US-04 (`hesc.ny.gov`) accepted for noncommercial factual use.
- [x] **No general ToS / privacy-only hosts:** US-06 (`wsac.wa.gov`) and US-08 (`losfa.laregents.edu`) accepted
      under factual-fields-only reuse, and the privacy-only findings for US-03, US-09, US-12, US-13, US-14 and
      US-15.
- [x] **Excluded hosts** (`vsac.org`, `iie.org`, `us.fulbrightonline.org`, `uconn.edu`,
      `fulbrightprogram.org`) remain disabled.
- [x] Approved hosts' robots.txt and terms were re-checked with `BursaryBot/0.1` at enable time and recorded in
      `sources.seed.yaml`; no rules or terms conflicted with the approved use.

Step 8 enabled the 15 hosts and runs polite batches; any new host, including Wave 2 candidates, needs its own
robots.txt/ToS research and human sign-off before it can be added.
