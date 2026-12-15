/**
 * Reading an Edinburgh funding page.
 *
 * The registryservices subsite is Drupal: every award page carries one
 * `<main>`, an `<h1>`, a lead paragraph and an "Eligibility" heading, while a
 * category or school listing page carries the heading and lead but no
 * eligibility section. That one fact separates a record from an index without
 * guessing from the URL.
 */
import { htmlToText } from "../../verify/page-text.js";

export const MAX_SNIPPET_WORDS = 30;
export const MAX_SNIPPET_CHARS = 380;

export interface Sentence {
  text: string;
  start: number;
}

export interface EdinburghPage {
  url: string;
  mainHtml: string;
  text: string;
  title: string;
  lead: string;
}

export function readMainHtml(html: string): string | null {
  const match = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  return match?.[1] ?? null;
}

/** A detail page states eligibility; a listing page does not. */
export function hasEligibilitySection(mainHtml: string): boolean {
  return /<h[23]\b[^>]*>[\s\S]{0,400}?\bEligibility\b[\s\S]{0,120}?<\/h[23]>/i.test(mainHtml);
}

function firstMatchText(html: string, pattern: RegExp): string | null {
  const match = pattern.exec(html);
  if (!match) return null;
  const inner = match[1] ?? match[0];
  const text = htmlToText(inner);
  return text.length > 0 ? text : null;
}

/** Cap at the contract's 300 characters without splitting a word. */
export function clip(text: string, limit = 300): string {
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");
  return (space > limit * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.]+$/, "");
}

export function readPage(url: string, html: string): EdinburghPage | null {
  const mainHtml = readMainHtml(html);
  if (mainHtml === null || !hasEligibilitySection(mainHtml)) return null;

  const title = firstMatchText(mainHtml, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (title === null) return null;

  const lead =
    firstMatchText(mainHtml, /<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i) ??
    firstMatchText(mainHtml, /<p\b[^>]*>([\s\S]*?)<\/p>/i);
  if (lead === null) return null;

  return {
    url,
    mainHtml,
    text: htmlToText(mainHtml),
    title: clip(title),
    lead: clip(lead),
  };
}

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

    let end = index + 1;
    while (end < text.length && /["')\]]/.test(text[end] ?? "")) end += 1;

    const raw = text.slice(start, end).trim();
    if (raw.length > 0) sentences.push({ text: raw, start });
    start = end;
  }

  const tail = text.slice(start).trim();
  if (tail.length > 0) sentences.push({ text: tail, start });

  return sentences;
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
