/**
 * Effort classifier.
 *
 * Effort is a product claim ("no essay", "full portfolio"), so D013 applies:
 * classify only from words the page actually used, and return null when the
 * page never describes the application work. Nothing defaults to `no_essay`.
 */
import type { EffortLevel } from "@bursary/schema";

const NO_WRITING = /\bno\s+(?:essay|personal statement|statement of purpose|writing sample)\b/i;
const PORTFOLIO = /\b(?:portfolio|audition|showreel|show reel)\b/i;
const ESSAY =
  /\b(?:essay|personal statement|statement of purpose|statement of intent|research proposal|writing sample|dissertation proposal|(?:comprehensive|detailed)\s+statement\s+(?:about|of|on)\b|statement\s+of\s+(?:the\s+)?reasons\b)/i;
const REFERENCES = /\b(?:references?|bibliography|citations?|cited sources?)\b/i;
const SHORT_FORM =
  /\b(?:short answer|short answers|short response|short statement|questionnaire|motivation letter|letter of motivation|cover letter)\b/i;
const FORM_ONLY = /\b(?:application form|online form|nomination form|no writing)\b/i;

export function classifyEffort(text: string | null | undefined): EffortLevel | null {
  if (!text) return null;
  const page = text.trim();
  if (page.length === 0) return null;

  if (NO_WRITING.test(page)) return "no_essay";
  if (PORTFOLIO.test(page)) return "full_portfolio";
  if (ESSAY.test(page) && REFERENCES.test(page)) return "essay_refs";
  if (ESSAY.test(page)) return "essay";
  if (SHORT_FORM.test(page)) return "short_form";
  if (FORM_ONLY.test(page)) return "no_essay";
  return null;
}
