/**
 * Reads design tokens out of plain CSS.
 *
 * The stylesheet is the single source of truth, so the audit has to read the
 * same bytes the browser ships instead of a parallel TS copy that can drift.
 * The parser is intentionally small: comments, one block per selector, and
 * `--name: value;` declarations on their own line.
 */
export type TokenMap = Readonly<Record<string, string>>;

export function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, "");
}

/** Declarations of exactly one selector block, keyed by custom property name. */
export function extractBlock(css: string, selector: string): TokenMap {
  const source = stripCssComments(css);
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const start = new RegExp(`${escaped}\\s*\\{`).exec(source);
  if (!start) throw new Error(`Missing the ${selector} block`);

  // Open on the brace itself: the first declaration starts right after it.
  const open = start.index + start[0].length - 1;
  let depth = 0;
  let end = -1;
  for (let index = open; index < source.length; index += 1) {
    const character = source[index];
    if (character === "{") depth += 1;
    else if (character === "}") {
      depth -= 1;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }
  if (end < 0) throw new Error(`Unclosed ${selector} block`);

  const tokens: Record<string, string> = {};
  for (const declaration of source.slice(open + 1, end).split(";")) {
    const entry = declaration.trim();
    if (!entry.startsWith("--")) continue;
    const colon = entry.indexOf(":");
    if (colon <= 2) continue;
    const name = entry.slice(0, colon).trim();
    const value = entry.slice(colon + 1).trim();
    if (value) tokens[name] = value;
  }
  return tokens;
}

export interface ThemeTokens {
  readonly light: TokenMap;
  readonly dark: TokenMap;
}

/** Both themes declared by a stylesheet: `:root` and `[data-theme="dark"]`. */
export function readThemes(css: string): ThemeTokens {
  return { light: extractBlock(css, ":root"), dark: extractBlock(css, '[data-theme="dark"]') };
}

export function token(tokens: TokenMap, name: string): string {
  const value = tokens[name];
  if (!value) throw new Error(`Missing token ${name}`);
  return value;
}
