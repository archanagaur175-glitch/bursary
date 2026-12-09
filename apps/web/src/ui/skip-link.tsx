/**
 * The first focusable element in the document: keyboard users can jump the
 * header without tabbing through it.
 */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only rounded-sm bg-accent px-3 py-2 text-on-accent focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-(--layer-toast)"
    >
      Skip to content
    </a>
  );
}
