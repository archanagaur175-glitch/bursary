/**
 * Sourcing pipeline boundary.
 *
 * `report` summarises a validated seed dataset, `sources` validates the
 * committed source registry, `crawl` fetches one approved source document with
 * robots checks, rate limits, conditional GET and content hashing, and `parse`
 * reads JSON-LD and RSS from a cached document. The extractor boundary and
 * evidence verifier are library modules until the offline end-to-end task
 * wires them to a command; the rollover stage likewise arrives later. `review`
 * is the operator side of the admin review queue.
 */
export const PIPELINE_PACKAGE = "@bursary/pipeline";

export { formatSummary, summarizeDataset, type DatasetSummary } from "./report.js";
export {
  DEFAULT_REGISTRY_PATH,
  formatRegistry,
  loadSourceRegistry,
  parseSourceRegistry,
  summarizeRegistry,
  SourceRegistryError,
  type RegistrySummary,
} from "./sources.js";
export {
  DEFAULT_CRAWL_STATE_PATH,
  CrawlRefusedError,
  crawlSource,
  formatCrawlOutcome,
  type CrawlOptions,
  type CrawlOutcome,
} from "./crawl.js";
export {
  createHostRateLimiter,
  fetchDocument,
  fetchRobots,
  hashBody,
  type DocumentFetchOptions,
  type FetchedDocument,
  type HostWait,
  type RobotsFetchOptions,
} from "./fetch/document.js";
export { EMPTY_ROBOTS, isPathAllowed, parseRobots, type RobotsRules } from "./fetch/robots.js";
export {
  extractJsonLdScripts,
  findNodesByType,
  jsonLdNodes,
  jsonLdTypes,
  nodeTypes,
  parseJsonLdBlocks,
  typeName,
  type JsonLdBlock,
  type JsonLdNode,
} from "./parse/jsonld.js";
export { parseFeed, type FeedItem, type FeedKind, type ParsedFeed } from "./parse/rss.js";
export { MockExtractor, type MockPage } from "./extract/mock.js";
export {
  EdinburghExtractor,
  discoverFundingLinks,
  type EdinburghExtractorOptions,
} from "./extract/edinburgh/index.js";
export {
  DaadExtractor,
  decodeDaadEntities,
  discoverDaadLinks,
  readDaadPage,
  type DaadPage,
  type DaadSection,
} from "./extract/daad/index.js";
export {
  GENERIC_HOST_CONFIGS,
  GenericHtmlExtractor,
  canonicalHostFor,
  configForUrl,
  countryCodesFromList,
  discoverGenericLinks,
  extractAmount,
  extractCountries,
  extractDeadline,
  extractLevels,
  extractMerit,
  extractNeed,
  extractStudyCountries,
  extractValueText,
  inferAwardType,
  inferRecurrence,
  normalizeHost,
  pathMatchesPrefix,
  readGenericPage,
  splitDeadlineSentences,
  statusFor,
  type AmountClaim,
  type BooleanClaim,
  type CountriesResult,
  type CountryClaim,
  type DeadlineClaim,
  type DeadlineOptions,
  type GenericExtractorOptions,
  type GenericHostConfig,
  type GenericPage,
  type LevelClaim,
  type StudyCountryRule,
} from "./extract/generic/index.js";
export {
  RoutedExtractor,
  extractorForUrl,
  isDaadHost,
  isEdinburghHost,
  type ExtractorRoutingOptions,
} from "./extract/registry.js";
export type { DiscoverInput, ExtractInput, Extractor } from "./extract/types.js";
export { snippetStatesCurrency, snippetStatesNumber, snippetStatesText } from "./verify/claims.js";
export { verifyExtraction, type VerificationResult } from "./verify/evidence.js";
export {
  formatVerificationReport,
  verifyAndScore,
  type VerificationOutcome,
  type VerificationReport,
  type VerifyAndScoreInput,
} from "./verify/scoring.js";
export { decodeHtmlEntities, htmlToText } from "./verify/page-text.js";
export {
  addUnique,
  buildCountryIndex,
  buildDisciplineIndex,
  buildInstitutionIndex,
  classifyEffort,
  matchKey,
  normalizeCountry,
  normalizeCurrency,
  normalizeDate,
  normalizeDiscipline,
  normalizeInstitution,
  synonymTargets,
  tokenKey,
  type CountryIndex,
  type CountryRecord,
  type DisciplineIndex,
  type DisciplineRecord,
  type InstitutionIndex,
  type InstitutionRecord,
} from "./normalize/index.js";
export {
  canonicalUrl,
  dedupeCandidate,
  fingerprintHash,
  fingerprintOf,
  normalizeFingerprintText,
  sha256Hex,
  trigramSimilarity,
  trigrams,
  type DedupeIdentity,
  type DedupeKind,
  type DedupeOptions,
  type DedupeReason,
  type DedupeResult,
  type FingerprintInput,
} from "./dedupe/index.js";
export {
  addMonths,
  cycleLabel,
  formatRolloverReport,
  projectDeadline,
  rolloverDataset,
  rolloverRecord,
  type CycleDraft,
  type RolloverChange,
  type RolloverInput,
  type RolloverOptions,
  type RolloverOutcome,
  type RolloverResult,
  type RolloverSummary,
  type ScholarshipCycleDraft,
} from "./rollover/index.js";
export {
  formatEndToEndReport,
  runEndToEnd,
  type CandidateOutcome,
  type CandidateResult,
  type DocumentResult,
  type EndToEndInput,
  type EndToEndResult,
  type EndToEndSummary,
  type PipelineDocument,
} from "./e2e/index.js";
export {
  formatParseReport,
  inspectDocument,
  isFeedDocument,
  type DocumentParseReport,
} from "./parse/inspect.js";
export {
  loadCrawlState,
  saveCrawlState,
  type CrawlState,
  type DocumentState,
} from "./fetch/state.js";
export {
  DECISION_STATUS,
  listReviewItems,
  resolveReviewItem,
  ReviewPublishError,
  serializeReviewRow,
  type ListReviewOptions,
  type ResolveReviewOptions,
  type ReviewDatabase,
  type ReviewRow,
} from "./review/queue.js";
export {
  REVIEW_DECISIONS,
  REVIEW_USAGE,
  parseReviewArgs,
  type ReviewArgs,
  type ReviewDecision,
  type ReviewListArgs,
  type ReviewResolveArgs,
} from "./review/args.js";
export { formatResolvedReview, formatReviewList } from "./review/format.js";
export {
  formatJobReport,
  runPipelineJob,
  selectCrawlSources,
  type CrawlSelection,
  type CrawlShard,
  type CrawledDocumentSummary,
  type DocumentOutcome,
  type PipelineDatabase,
  type PipelineJobOptions,
  type PipelineJobResult,
  type PipelineJobSummary,
} from "./job/index.js";
export {
  CATALOGUE_MERGE_REASONS,
  writeCatalogueMerge,
  type CatalogueMergeReason,
  type CatalogueMergeResult,
  type CatalogueMergeWrite,
} from "./job/index.js";
