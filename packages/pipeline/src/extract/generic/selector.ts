/**
 * Fail-closed CSS selector engine for host configs.
 *
 * It supports only the simple grammar host configs use: comma lists, tag,
 * `#id`, `.class`, attribute presence and `=`, `^=`, `$=`, `*=` comparisons,
 * descendant and child (`>`) combinators. Anything else (pseudo-classes,
 * sibling combinators, escaped identifiers) is refused by returning no matches
 * rather than silently matching the wrong element.
 */
import {
  attrOf,
  childrenOf,
  isElement,
  isParentNode,
  parentElement,
  type Element,
  type Node,
} from "./dom.js";

interface AttributeTest {
  name: string;
  operator: "=" | "^=" | "$=" | "*=" | null;
  value: string | null;
}

interface Compound {
  tag: string | null;
  id: string | null;
  classes: string[];
  attrs: AttributeTest[];
}

type Combinator = "descendant" | "child";

interface Complex {
  parts: Compound[];
  combinators: Combinator[];
}

const IDENT = /^[A-Za-z0-9_-]+$/;
const ATTRIBUTE =
  /^\s*([A-Za-z_:][-A-Za-z0-9_:.]*)\s*(?:(\^=|\$=|\*=|~=|\|=|=)\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?\s*$/;

function readIdentifier(input: string, start: number): { value: string; next: number } | null {
  let end = start;
  while (end < input.length && /[A-Za-z0-9_-]/.test(input[end] ?? "")) end += 1;
  const value = input.slice(start, end);
  return IDENT.test(value) && value.length > 0 ? { value, next: end } : null;
}

function parseAttribute(raw: string): AttributeTest | null {
  const match = ATTRIBUTE.exec(raw);
  if (!match) return null;
  const operator = match[2] ?? null;
  if (operator === "~=" || operator === "|=") return null;
  const value = match[3] ?? match[4] ?? match[5] ?? null;
  if (operator !== null && value === null) return null;
  return {
    name: (match[1] ?? "").toLowerCase(),
    operator: operator as AttributeTest["operator"],
    value,
  };
}

function parseCompound(input: string, start: number): { compound: Compound; next: number } | null {
  const compound: Compound = { tag: null, id: null, classes: [], attrs: [] };
  let index = start;
  let consumed = 0;

  while (index < input.length) {
    const char = input[index] ?? "";
    if (/\s|<|>/.test(char)) break;

    if (char === "#" || char === ".") {
      const ident = readIdentifier(input, index + 1);
      if (!ident) return null;
      if (char === "#") {
        if (compound.id !== null) return null;
        compound.id = ident.value;
      } else {
        compound.classes.push(ident.value);
      }
      index = ident.next;
      consumed += 1;
      continue;
    }

    if (char === "[") {
      let end = index + 1;
      let quote: string | null = null;
      while (end < input.length) {
        const current = input[end] ?? "";
        if (quote !== null) {
          if (current === quote) quote = null;
        } else if (current === '"' || current === "'") {
          quote = current;
        } else if (current === "]") {
          break;
        }
        end += 1;
      }
      if (end >= input.length || input[end] !== "]") return null;
      const attr = parseAttribute(input.slice(index + 1, end));
      if (!attr) return null;
      compound.attrs.push(attr);
      index = end + 1;
      consumed += 1;
      continue;
    }

    if (char === "*") {
      if (compound.tag !== null || consumed > 0) return null;
      compound.tag = "*";
      index += 1;
      consumed += 1;
      continue;
    }

    if (/[A-Za-z]/.test(char)) {
      if (compound.tag !== null) return null;
      const ident = readIdentifier(input, index);
      if (!ident) return null;
      compound.tag = ident.value.toLowerCase();
      index = ident.next;
      consumed += 1;
      continue;
    }

    return null;
  }

  if (consumed === 0) return null;
  return { compound, next: index };
}

function parseComplex(raw: string): Complex | null {
  const input = raw.trim();
  if (input.length === 0) return null;

  const first = parseCompound(input, 0);
  if (!first) return null;
  const parts: Compound[] = [first.compound];
  const combinators: Combinator[] = [];
  let index = first.next;

  while (index < input.length) {
    const before = index;
    while (index < input.length && /\s/.test(input[index] ?? "")) index += 1;
    if (index >= input.length) break;

    let combinator: Combinator = "descendant";
    if (input[index] === ">") {
      combinator = "child";
      index += 1;
      while (index < input.length && /\s/.test(input[index] ?? "")) index += 1;
    } else if (index === before) {
      return null;
    }
    if (index >= input.length) return null;

    const next = parseCompound(input, index);
    if (!next || next.next === index) return null;
    combinators.push(combinator);
    parts.push(next.compound);
    index = next.next;
  }

  return { parts, combinators };
}

function splitSelectorList(selector: string): string[] | null {
  const parts: string[] = [];
  let start = 0;
  let bracket = 0;
  let quote: string | null = null;

  for (let index = 0; index < selector.length; index += 1) {
    const char = selector[index] ?? "";
    if (quote !== null) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'") {
      quote = char;
    } else if (char === "[") {
      bracket += 1;
    } else if (char === "]") {
      bracket -= 1;
      if (bracket < 0) return null;
    } else if (char === "," && bracket === 0) {
      parts.push(selector.slice(start, index));
      start = index + 1;
    }
  }

  if (quote !== null || bracket !== 0) return null;
  parts.push(selector.slice(start));
  return parts;
}

export function parseSelector(selector: string): Complex[] | null {
  const rawParts = splitSelectorList(selector);
  if (!rawParts || rawParts.length === 0) return null;
  const parsed: Complex[] = [];
  for (const part of rawParts) {
    if (part.trim().length === 0) return null;
    const complex = parseComplex(part);
    if (!complex) return null;
    parsed.push(complex);
  }
  return parsed;
}

function matchesCompound(element: Element, compound: Compound): boolean {
  if (
    compound.tag !== null &&
    compound.tag !== "*" &&
    element.tagName.toLowerCase() !== compound.tag
  ) {
    return false;
  }
  if (compound.id !== null && attrOf(element, "id") !== compound.id) return false;
  if (compound.classes.length > 0) {
    const classes = (attrOf(element, "class") ?? "").split(/\s+/).filter(Boolean);
    for (const name of compound.classes) {
      if (!classes.includes(name)) return false;
    }
  }
  for (const test of compound.attrs) {
    const value = attrOf(element, test.name);
    if (value === null) return false;
    if (test.operator === null || test.value === null) continue;
    if (test.operator === "=" && value !== test.value) return false;
    if (test.operator === "^=" && !value.startsWith(test.value)) return false;
    if (test.operator === "$=" && !value.endsWith(test.value)) return false;
    if (test.operator === "*=" && !value.includes(test.value)) return false;
  }
  return true;
}

function matchesComplex(element: Element, complex: Complex): boolean {
  const last = complex.parts.length - 1;
  const lastPart = complex.parts[last];
  if (!lastPart || !matchesCompound(element, lastPart)) return false;

  let current: Element | null = element;
  for (let index = last - 1; index >= 0; index -= 1) {
    const target = complex.parts[index];
    if (!target) return false;
    const combinator = complex.combinators[index];

    if (combinator === "child") {
      const parent = parentElement(current);
      if (!parent || !matchesCompound(parent, target)) return false;
      current = parent;
      continue;
    }

    let ancestor = parentElement(current);
    let found: Element | null = null;
    while (ancestor) {
      if (matchesCompound(ancestor, target)) {
        found = ancestor;
        break;
      }
      ancestor = parentElement(ancestor);
    }
    if (!found) return false;
    current = found;
  }

  return true;
}

export function querySelectorAll(root: Node, selector: string): Element[] {
  const complexes = parseSelector(selector);
  if (!complexes) return [];

  const results: Element[] = [];
  const visit = (node: Node): void => {
    for (const child of childrenOf(node)) {
      if (isElement(child)) {
        if (complexes.some((complex) => matchesComplex(child, complex))) results.push(child);
        visit(child);
      } else if (isParentNode(child)) {
        visit(child);
      }
    }
  };
  visit(root);
  return results;
}

export function querySelector(root: Node, selector: string): Element | null {
  return querySelectorAll(root, selector)[0] ?? null;
}
