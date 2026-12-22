/**
 * Offset-preserving masks for the generic reader.
 *
 * A guard that suppresses wording (prior credentials, acronyms, excluded
 * sentences) must not move any other text, because evidence snippets are cut
 * from the original page text by position. Every mask replaces characters with
 * spaces and keeps the string length unchanged.
 */
import { splitSentences } from "../text.js";

function testPattern(pattern: RegExp, text: string): boolean {
  return new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, "")).test(text);
}

function maskRanges(text: string, ranges: readonly [number, number][]): string {
  if (ranges.length === 0) return text;
  const chars = text.split("");
  for (const [start, end] of ranges) {
    for (let index = Math.max(0, start); index < Math.min(chars.length, end); index += 1) {
      chars[index] = " ";
    }
  }
  return chars.join("");
}

/** Mask every match of the supplied patterns without changing offsets. */
export function maskMatches(text: string, patterns: readonly RegExp[]): string {
  const ranges: [number, number][] = [];
  for (const pattern of patterns) {
    const rx = new RegExp(pattern.source, `${pattern.flags.replace(/[gy]/g, "")}g`);
    for (const match of text.matchAll(rx)) {
      if (match.index === undefined || match[0].length === 0) continue;
      ranges.push([match.index, match.index + match[0].length]);
    }
  }
  return maskRanges(text, ranges);
}

/** Mask every sentence matching any of the supplied patterns. */
export function maskExcludedSentences(text: string, patterns: readonly RegExp[]): string {
  if (patterns.length === 0) return text;
  const ranges: [number, number][] = [];
  for (const sentence of splitSentences(text)) {
    if (!patterns.some((pattern) => testPattern(pattern, sentence.text))) continue;
    ranges.push([sentence.start, sentence.start + sentence.text.length]);
  }
  return maskRanges(text, ranges);
}
