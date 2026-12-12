import type { TokenParse } from "../search/tokens";
import { Badge } from "../ui/badge";

/**
 * What the typed line will do, before it is applied.
 *
 * Recognised tokens are listed with the value they resolve to, so `level:master`
 * shows as `Level Postgraduate`; a token that cannot be honoured is shown
 * verbatim beside its reason instead of disappearing. Nothing here mutates the
 * filter: the palette applies the parse only when the button is pressed.
 */
export function TokenPreview({ parse }: { readonly parse: TokenParse }) {
  return (
    <div className="mt-3 space-y-3">
      <div aria-live="polite">
        {parse.recognised.length === 0 ? (
          <p className="text-sm text-ink-muted">Nothing to apply yet.</p>
        ) : (
          <ul aria-label="Filters that will apply" className="flex flex-wrap gap-2">
            {parse.recognised.map((entry, index) => (
              <li key={`${entry.token}-${index}`}>
                <Badge tone="neutral">
                  <span className="capitalize text-ink-muted">{entry.key}</span>
                  <span>{entry.label}</span>
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>

      {parse.problems.length > 0 && (
        <div role="alert" className="rounded-sm border border-warn bg-surface p-3">
          <p className="text-sm font-medium text-warn">Skipped</p>
          <ul className="mt-1 space-y-1">
            {parse.problems.map((problem, index) => (
              <li key={`${problem.token}-${index}`} className="text-sm text-ink">
                <code className="rounded-xs bg-surface-sunken px-1 py-0.5 font-mono text-xs text-ink">
                  {problem.token}
                </code>{" "}
                {problem.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
