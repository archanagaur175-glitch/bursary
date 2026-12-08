export {
  canonicalUrl,
  fingerprintHash,
  fingerprintOf,
  normalizeFingerprintText,
  sha256Hex,
  type FingerprintInput,
} from "./canonical.js";
export { trigramSimilarity, trigrams } from "./trigram.js";
export {
  dedupeCandidate,
  type DedupeIdentity,
  type DedupeKind,
  type DedupeOptions,
  type DedupeReason,
  type DedupeResult,
} from "./dedupe.js";
