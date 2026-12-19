/**
 * Small parse5 helpers shared by the generic reader and link discovery.
 *
 * Parsing keeps source locations so an element's original inner HTML can be
 * sliced from the fetched body; serialisation is only a fallback when a
 * malformed document has no complete location (for example an unclosed tag).
 */
import { parse, serialize, serializeOuter } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

export type Document = DefaultTreeAdapterTypes.Document;
export type Element = DefaultTreeAdapterTypes.Element;
export type ParentNode = DefaultTreeAdapterTypes.ParentNode;
export type Node = DefaultTreeAdapterTypes.Node;
export type TextNode = DefaultTreeAdapterTypes.TextNode;

export function parseDocument(html: string): Document {
  return parse(html, { sourceCodeLocationInfo: true });
}

export function isElement(node: Node): node is Element {
  return "tagName" in node;
}

export function isTextNode(node: Node): node is TextNode {
  return node.nodeName === "#text";
}

export function isParentNode(node: Node): node is ParentNode {
  return "childNodes" in node;
}

export function childrenOf(node: Node): readonly Node[] {
  return isParentNode(node) ? node.childNodes : [];
}

export function parentElement(node: Node): Element | null {
  const parent = "parentNode" in node ? node.parentNode : null;
  return parent !== null && parent !== undefined && isElement(parent) ? parent : null;
}

export function attrOf(element: Element, name: string): string | null {
  const target = name.toLowerCase();
  return element.attrs.find((attr) => attr.name.toLowerCase() === target)?.value ?? null;
}

/** The element's original inner HTML, or the serialised children as fallback. */
export function rawInnerHtml(html: string, element: Element): string {
  const location = element.sourceCodeLocation;
  if (location?.startTag && location.endTag) {
    const from = location.startTag.endOffset;
    const to = location.endTag.startOffset;
    if (from >= 0 && to >= from && to <= html.length) return html.slice(from, to);
  }
  return serialize(element);
}

/** The element's original outer HTML, or the serialised element as fallback. */
export function rawOuterHtml(html: string, element: Element): string {
  const location = element.sourceCodeLocation;
  if (
    location &&
    location.startOffset >= 0 &&
    location.endOffset >= location.startOffset &&
    location.endOffset <= html.length
  ) {
    return html.slice(location.startOffset, location.endOffset);
  }
  return serializeOuter(element);
}
