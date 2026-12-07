/**
 * Sourcing pipeline boundary.
 *
 * `report` summarises a validated seed dataset, `sources` validates the
 * committed source registry, `crawl` fetches one approved source document with
 * robots checks, rate limits, conditional GET and content hashing, and `parse`
 * reads JSON-LD and RSS from a cached document. The extraction, verification
 * and rollover stages arrive in later Phase 1 tasks and their CLI commands
 * refuse to run until then.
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
