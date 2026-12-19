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
import { clip } from "../text.js";

export {
  MAX_SNIPPET_CHARS,
  MAX_SNIPPET_WORDS,
  clip,
  snippetAt,
  snippetFor,
  splitSentences,
  statedValuePhrase,
  valueTextClaim,
  type Sentence,
  type ValueTextClaim,
} from "../text.js";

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
