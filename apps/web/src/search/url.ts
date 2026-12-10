/**
 * The filter's URL grammar.
 *
 * The URL is the only filter state the server needs: every value is parsed
 * back through the shared schema, so a hand-edited or truncated link can never
 * reach the query builder as something the contract would reject. Unknown
 * values are dropped rather than thrown away wholesale, which keeps a bad
 * parameter from erasing an otherwise valid filter.
 *
 * Serialising is canonical: defaults are omitted and list values are sorted,
 * so two users with the same filter share one link and a saved filter stays
 * stable.
 */
import {
  AWARD_TYPES,
  DEFAULT_FILTER,
  EDUCATION_LEVELS,
  EFFORT_LEVELS,
  FILTER_SORTS,
  RECURRENCES,
  SCHOLARSHIP_STATUSES,
  scholarshipFilterSchema,
  type ScholarshipFilter,
} from "@bursary/schema";

const PARAM = {
  q: "q",
  levels: "level",
  studyCountries: "country",
  citizenship: "citizen",
  disciplines: "discipline",
  institutions: "institution",
  awardTypes: "type",
  effort: "effort",
  status: "status",
  recurrence: "recur",
  currency: "cur",
  amountMin: "min",
  amountMax: "max",
  deadlineBefore: "before",
  includeUnknown: "unknown",
  sort: "sort",
  page: "page",
  pageSize: "size",
} as const;

/** The read half of `URLSearchParams`, so tests can pass a plain stub. */
export interface FilterParams {
  get(name: string): string | null;
  getAll(name: string): string[];
}

const unique = <T>(values: readonly T[]): T[] => [...new Set(values)];

function pickEnum<T extends string>(allowed: readonly T[], values: readonly string[]): T[] {
  return unique(
    values.filter((value): value is T => (allowed as readonly string[]).includes(value)),
  );
}

function pickCodes(values: readonly string[]): string[] {
  const codes = values
    .map((value) => value.trim().toUpperCase())
    .filter((v) => /^[A-Z]{2}$/.test(v));
  return unique(codes);
}

function pickText(values: readonly string[]): string[] {
  return unique(
    values.map((value) => value.trim()).filter((value) => value.length > 0 && value.length <= 160),
  ).slice(0, 50);
}

function pickAmount(value: string | null): number | null {
  if (value === null || value.trim() === "") return null;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return null;
  return amount;
}

function pickInteger(value: string | null, fallback: number, min: number, max: number): number {
  if (value === null) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function pickDate(value: string | null): string | null {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? value : null;
}

/** Parses any query string, falling back to the defaults for what it cannot trust. */
export function parseFilter(params: FilterParams): ScholarshipFilter {
  const currency = (params.get(PARAM.currency) ?? "").trim().toUpperCase();

  const candidate = {
    q: (params.get(PARAM.q) ?? "").trim().slice(0, 200),
    levels: pickEnum(EDUCATION_LEVELS, params.getAll(PARAM.levels)),
    studyCountries: pickCodes(params.getAll(PARAM.studyCountries)),
    citizenship: pickCodes([params.get(PARAM.citizenship) ?? ""])[0] ?? null,
    disciplines: pickText(params.getAll(PARAM.disciplines)),
    institutions: pickText(params.getAll(PARAM.institutions)),
    awardTypes: pickEnum(AWARD_TYPES, params.getAll(PARAM.awardTypes)),
    effort: pickEnum(EFFORT_LEVELS, params.getAll(PARAM.effort)),
    status: pickEnum(SCHOLARSHIP_STATUSES, params.getAll(PARAM.status)),
    recurrence: pickEnum(RECURRENCES, params.getAll(PARAM.recurrence)),
    currency: /^[A-Z]{3}$/.test(currency) ? currency : null,
    amountMin: pickAmount(params.get(PARAM.amountMin)),
    amountMax: pickAmount(params.get(PARAM.amountMax)),
    deadlineBefore: pickDate(params.get(PARAM.deadlineBefore)),
    includeUnknown: params.get(PARAM.includeUnknown) !== "0",
    sort: pickEnum(FILTER_SORTS, [params.get(PARAM.sort) ?? ""])[0] ?? DEFAULT_FILTER.sort,
    page: pickInteger(params.get(PARAM.page), DEFAULT_FILTER.page, 1, 1000),
    pageSize: pickInteger(params.get(PARAM.pageSize), DEFAULT_FILTER.pageSize, 1, 100),
  };

  // A range the wrong way round is dropped as a pair: applying half of it would
  // silently answer a different question than the link asked.
  const ordered =
    candidate.amountMin !== null &&
    candidate.amountMax !== null &&
    candidate.amountMin > candidate.amountMax
      ? { ...candidate, amountMin: null, amountMax: null }
      : candidate;

  const parsed = scholarshipFilterSchema.safeParse(ordered);
  return parsed.success ? parsed.data : { ...DEFAULT_FILTER };
}

/** Canonical query string; empty when the filter is the default. */
export function serializeFilter(filter: ScholarshipFilter): string {
  const params = new URLSearchParams();
  const list = (name: string, values: readonly string[]) => {
    for (const value of [...values].sort()) params.append(name, value);
  };

  if (filter.q) params.set(PARAM.q, filter.q);
  list(PARAM.levels, filter.levels);
  list(PARAM.studyCountries, filter.studyCountries);
  if (filter.citizenship) params.set(PARAM.citizenship, filter.citizenship);
  list(PARAM.disciplines, filter.disciplines);
  list(PARAM.institutions, filter.institutions);
  list(PARAM.awardTypes, filter.awardTypes);
  list(PARAM.effort, filter.effort);
  list(PARAM.status, filter.status);
  list(PARAM.recurrence, filter.recurrence);
  if (filter.currency) params.set(PARAM.currency, filter.currency);
  if (filter.amountMin !== null) params.set(PARAM.amountMin, String(filter.amountMin));
  if (filter.amountMax !== null) params.set(PARAM.amountMax, String(filter.amountMax));
  if (filter.deadlineBefore) params.set(PARAM.deadlineBefore, filter.deadlineBefore);
  if (!filter.includeUnknown) params.set(PARAM.includeUnknown, "0");
  if (filter.sort !== DEFAULT_FILTER.sort) params.set(PARAM.sort, filter.sort);
  if (filter.page !== DEFAULT_FILTER.page) params.set(PARAM.page, String(filter.page));
  if (filter.pageSize !== DEFAULT_FILTER.pageSize) {
    params.set(PARAM.pageSize, String(filter.pageSize));
  }

  return params.toString();
}

/** A copy with the patch applied, always back on page one when a filter moves. */
export function patchFilter(
  filter: ScholarshipFilter,
  patch: Partial<ScholarshipFilter>,
): ScholarshipFilter {
  return { ...filter, page: 1, ...patch };
}

/** Next hands pages a plain record; this normalises it into query parameters. */
export function toParams(
  record: Readonly<Record<string, string | string[] | undefined>>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (Array.isArray(value)) value.forEach((entry) => params.append(key, entry));
    else if (value !== undefined) params.append(key, value);
  }
  return params;
}
