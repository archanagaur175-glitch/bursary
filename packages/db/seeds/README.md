# Seed data

Reference taxonomy and scholarship seed files. Every file records where its rows
came from and when they were retrieved. Nothing here is typed from memory: each
row either comes from a machine-readable dataset or is left out.

## `countries.json`

- Source: ISO 3166-1 via https://github.com/lukes/ISO-3166-Countries-with-Regional-Codes
  (`all/all.json`, retrieved 2026-12-06).
- Rows: 249 territories with `code` (alpha-2), `alpha3`, `name`, `region`,
  `subregion` and `is_active`.
- Used for `countries`, and as the reference for every `country_code` /
  `provider_country` / citizenship list.

## `disciplines.json`

- Source: UNESCO Institute for Statistics, ISCED-F 2013 broad fields
  (https://uis.unesco.org/en/isced-fields-education-and-training). The 11 broad
  field names were read from a live listing on 2026-12-06; the standard itself
  is the published ISCED-F 2013 classification.
- Rows: 11 broad fields, codes `00`–`10`.
- Scope decision: only broad fields are seeded in Phase 1. Narrow and detailed
  fields are added when the extractor can map them reliably, so `code` equals
  `broad_code` for every row.
- `Generic programmes and qualifications` (00) is intentionally present: real
  scholarships sometimes accept any field, and an empty discipline list means
  "unknown", not "all fields".

## `institutions.json`

- Source: Research Organization Registry (ROR) v2 API
  (`https://api.ror.org/v2/organizations?query=…`, retrieved 2026-12-06).
- Rows: 8 universities that appear as providers in the Phase 1 seed drafts, plus
  the University of Edinburgh (the approved Tier B sitemap source). Each row
  carries the ROR ID, the `ror_display` name, the country code from the ROR
  location, and the organisation's website link.
- ROR IDs are stored as full URLs (`https://ror.org/…`) because that is the
  identifier ROR publishes and resolves.

## `research/*.json`

Unvalidated research drafts grouped by education level (`hs`, `ug`, `pg`,
`phd`). They are **not** loaded by any script. Each record must pass the
`seedScholarshipSchema` contract, the evidence audit and a URL liveness check
before it may be promoted into a seed set. Records that fail are discarded, and
the real verified count is reported instead of padding the dataset.

## Loading

`pnpm db:seed:taxonomy` validates every taxonomy file with Zod and upserts the
rows. It is idempotent, so it can run after every migration.
