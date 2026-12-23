/**
 * Shared text bounds for deterministic extractors.
 *
 * Evidence snippets must stay verbatim, short and complete enough to prove the
 * claim they sit beside. Sentences are split on terminal punctuation only when
 * whitespace follows, with common abbreviations guarded so a snippet never
 * stops mid-reference.
 */
export const MAX_SNIPPET_WORDS = 30;
export const MAX_SNIPPET_CHARS = 380;

export interface Sentence {
  text: string;
  start: number;
}

const ABBREVIATION =
  /(?:^|[\s(["'])(?:e\.g\.|i\.e\.|resp\.|vs\.|approx\.|dr\.|prof\.|mr\.|mrs\.|ms\.|no\.|p\.|pp\.|fig\.|jan\.|feb\.|mar\.|apr\.|jun\.|jul\.|aug\.|sep\.|sept\.|oct\.|nov\.|dec\.|u\.s\.|u\.k\.|ph\.d\.|m\.s\.|m\.a\.|m\.b\.a\.|b\.a\.|b\.s\.|ed\.d\.|d\.phil\.)$/;

/**
 * Split visible text into sentences. A full stop only ends a sentence when
 * whitespace follows it, so times such as `11.00am` and decimals survive.
 */
export function splitSentences(text: string): Sentence[] {
  const sentences: Sentence[] = [];
  let start = 0;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char !== "." && char !== "!" && char !== "?") continue;
    const next = text[index + 1];
    if (next !== undefined && !/\s/.test(next)) continue;

    const before = text.slice(Math.max(0, index - 20), index + 1).toLowerCase();
    if (ABBREVIATION.test(before)) continue;

    let end = index + 1;
    while (end < text.length && /["')\]]/.test(text[end] ?? "")) end += 1;

    const segment = text.slice(start, end);
    const trimmed = segment.trim();
    if (trimmed.length > 0) {
      const leading = segment.length - segment.trimStart().length;
      sentences.push({ text: trimmed, start: start + leading });
    }
    start = end;
  }

  const segment = text.slice(start);
  const tail = segment.trim();
  if (tail.length > 0) {
    const leading = segment.length - segment.trimStart().length;
    sentences.push({ text: tail, start: start + leading });
  }

  return sentences;
}

/** Cap at the contract's character limit without splitting a word. */
export function clip(text: string, limit = 300): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return (space > limit * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "");
}

interface Word {
  start: number;
  end: number;
}

function wordsOf(text: string): Word[] {
  const words: Word[] = [];
  for (const match of text.matchAll(/\S+/g)) {
    const start = match.index ?? 0;
    words.push({ start, end: start + match[0].length });
  }
  return words;
}

function clampChars(text: string, at: number, length: number): string {
  if (text.length <= MAX_SNIPPET_CHARS) return text;
  const centre = at + Math.floor(length / 2);
  let from = Math.max(0, centre - Math.floor(MAX_SNIPPET_CHARS / 2));
  const to = Math.min(text.length, from + MAX_SNIPPET_CHARS);
  if (to === text.length) from = Math.max(0, to - MAX_SNIPPET_CHARS);
  const snippet = text.slice(from, to).trim();
  return snippet.length > 0 ? snippet : text.slice(Math.max(0, at), at + MAX_SNIPPET_CHARS);
}

/**
 * A verbatim window of at most 30 words and 380 characters around a match.
 * The whole sentence is used when it is already short enough.
 */
export function snippetAt(text: string, at: number, length: number): string {
  const sentences = splitSentences(text);
  const sentence =
    sentences.find((entry) => at >= entry.start && at < entry.start + entry.text.length) ??
    sentences.find((entry) => at < entry.start + entry.text.length) ??
    sentences[sentences.length - 1];

  const source = sentence?.text ?? text;
  const relativeAt = Math.max(0, at - (sentence?.start ?? 0));
  const words = wordsOf(source);
  if (words.length <= MAX_SNIPPET_WORDS) return clampChars(source, relativeAt, length);

  const matchWord = words.findIndex((word) => word.start <= relativeAt && word.end > relativeAt);
  const index = matchWord >= 0 ? matchWord : 0;
  let from = Math.max(0, index - 6);
  let to = Math.min(words.length, from + MAX_SNIPPET_WORDS);
  if (to < index + 12) to = Math.min(words.length, index + 12);
  from = Math.max(0, to - MAX_SNIPPET_WORDS);

  const window = source.slice(words[from]?.start ?? 0, words[to - 1]?.end ?? source.length);
  return clampChars(window, Math.max(0, relativeAt - (words[from]?.start ?? 0)), length);
}

/** The first sentence that matches, as a bounded verbatim snippet. */
export function snippetFor(
  text: string,
  pattern: RegExp,
): { snippet: string; match: string } | null {
  const match = pattern.exec(text);
  if (!match || match.index === undefined) return null;
  return { snippet: snippetAt(text, match.index, match[0].length), match: match[0] };
}

/**
 * Stated benefit phrases that name what an award provides without a figure.
 * The list is deliberately narrow: it accepts words the page used for a real
 * benefit rather than treating any sentence containing "scholarship" as a
 * value (CR-17, D065).
 */
const VALUE_UNIT = [
  "(?:full\\s+)?tuition\\s+(?:fee\\s+)?waivers?",
  "(?:full\\s+)?(?:tuition\\s+and\\s+)?fees?\\s+waivers?",
  "tuition[- ]free",
  "(?:full\\s+)?tuition(?:\\s+(?:(?:(?:and|&)\\s+)?(?:mandatory\\s+)?fees?|expenses?))?",
  "(?:(?:monthly|annual|yearly)\\s+)?(?:living\\s+)?stipends?",
  "living\\s+(?:costs?|allowance|expenses?)",
  "housing(?:\\s+(?:allowance|stipend|costs?|assistance|subsidy))?",
  "room\\s+(?:and|&)\\s+board(?:\\s+(?:allowance|stipend))?",
  "(?:book|textbook|course)\\s+(?:allowance|materials?)",
  "books?\\s+(?:and|&)\\s+(?:supplies|materials)",
  "study\\s+materials",
  "maintenance(?:\\s+(?:grant|allowance|stipend))?",
  "travel\\s+(?:costs?|allowance|grant|expenses?)",
  "research\\s+(?:costs?|allowance|grant|expenses?)",
  "(?:health|medical)\\s+insurance",
  "accommodation(?:\\s+costs?)?",
  "(?:full\\s+)?cost\\s+of\\s+attendance",
  "educational\\s+(?:expenses?|costs?)",
  "full\\s+(?:scholarships?|funding|rides?)",
  "full[- ]rides?",
].join("|");

const VALUE_PHRASE_SOURCE = `\\b(?:${VALUE_UNIT})(?:\\s*(?:,|and|&|plus|\\+)\\s*(?:a\\s+|an\\s+|the\\s+)?(?:${VALUE_UNIT}))*\\b(?![\\-\\u2013\\u2014])`;

const VERBAL_NEGATION =
  /\b(?:not|no|never|without|neither|nor|none|excludes?|excluding|ineligible|unavailable|doesn't|does not|do not|did not|will not|won't|cannot|can't|isn't|is not|aren't|are not)\b/i;

/** The clause before a phrase, stopping at punctuation or a contrastive connector. */
export function clauseBefore(sentence: string, at: number): string {
  const before = sentence.slice(0, at);
  let cut = 0;
  for (const boundary of before.matchAll(
    /[.;:!?]|,\s*(?:and|but|while|whereas|however|although|though)\b/gi,
  )) {
    cut = (boundary.index ?? 0) + boundary[0].length;
  }
  return before.slice(cut);
}

function normalizedLower(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

interface FoundPhrase {
  phrase: string;
  at: number;
  length: number;
}

export type ValuePhraseAcceptor = (
  sentence: string,
  phrase: string,
  at: number,
  length: number,
) => boolean;

/**
 * First stated benefit phrase in a sentence that is not locally negated and
 * that an optional caller predicate accepts.
 */
function findStatedValuePhrase(sentence: string, accept?: ValuePhraseAcceptor): FoundPhrase | null {
  const pattern = new RegExp(VALUE_PHRASE_SOURCE, "gi");
  for (const match of sentence.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (VERBAL_NEGATION.test(clauseBefore(sentence, index))) continue;
    const phrase = match[0].replace(/\s+/g, " ").trim();
    if (phrase.length === 0) continue;
    if (accept && !accept(sentence, phrase, index, match[0].length)) continue;
    return { phrase, at: index, length: match[0].length };
  }
  return null;
}

/** The first stated benefit phrase in a sentence that is not locally negated. */
export function statedValuePhrase(sentence: string, accept?: ValuePhraseAcceptor): string | null {
  return findStatedValuePhrase(sentence, accept)?.phrase ?? null;
}

export interface ValueTextClaim {
  text: string;
  snippet: string;
}

/**
 * The first verbatim stated benefit phrase with its bounded evidence snippet.
 * Callers may skip sentences or reject phrase occurrences they refuse to trust
 * (a "to be confirmed" page, a programme name, a rate label).
 */
export function valueTextClaim(
  text: string,
  skip?: (sentence: string) => boolean,
  accept?: ValuePhraseAcceptor,
): ValueTextClaim | null {
  for (const sentence of splitSentences(text)) {
    if (skip?.(sentence.text)) continue;
    const found = findStatedValuePhrase(sentence.text, accept);
    if (!found) continue;
    const snippet = snippetAt(text, sentence.start + found.at, found.length);
    if (!normalizedLower(snippet).includes(normalizedLower(found.phrase))) continue;
    return { text: clip(found.phrase), snippet };
  }
  return null;
}
