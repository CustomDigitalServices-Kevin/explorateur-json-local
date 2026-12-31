import { useDeferredValue, useMemo } from "react";
import { accessors } from "../core/expression";
import { locate, type Address, type JsonNode } from "../core/model";
import { rowId } from "../core/tree";
import { search, type SearchScope } from "../core/search";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";
import type { DraftProps } from "../ui/draft";
import type { DocumentSession } from "../ui/useDocument";
import { describeNode } from "./describe";

const SCOPES = ["all", "keys", "values"] as const satisfies readonly SearchScope[];

interface ResultsProps {
  session: DocumentSession;
  root: JsonNode;
  results: readonly Address[];
}

function Results({ session, root, results }: ResultsProps) {
  const { t } = useLocale();
  return (
    <ul className="scroll results" aria-label={t.search.results} data-testid="results">
      {results.map((address) => {
        const found = locate(root, address);
        return (
          found && (
            <li key={rowId(address)}>
              <button
                onClick={() => {
                  session.show(address);
                }}
              >
                <span className="code">{accessors(found.path) || t.tree.root}</span>
                <small>{describeNode(found.node, t)}</small>
              </button>
            </li>
          )
        );
      })}
    </ul>
  );
}

interface Props extends DraftProps {
  session: DocumentSession;
  root: JsonNode;
}

export function Search({ session, root, draft, onDraft }: Props) {
  const { t } = useLocale();
  const { query, scope } = draft;
  const deferred = useDeferredValue(query);
  const { results, more } = useMemo(() => search(root, deferred, scope), [root, deferred, scope]);
  const message = more ? t.search.more : results.length > 0 ? t.search.count : t.search.none;
  return (
    <div className="search">
      <div className="fields">
        <label>
          {t.search.label}
          <input
            type="search"
            data-testid="search"
            autoComplete="off"
            value={query}
            onChange={(event) => {
              onDraft({ query: event.target.value });
            }}
          />
        </label>
        <label>
          {t.search.scope}
          <select
            data-testid="scope"
            value={scope}
            onChange={(event) => {
              onDraft({ scope: SCOPES.find((item) => item === event.target.value) ?? "all" });
            }}
          >
            {SCOPES.map((item) => (
              <option key={item} value={item}>
                {t.search[item]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="hint" data-testid="search-status">
        {deferred.trim() && fill(message, { count: results.length })}
      </p>
      {results.length > 0 && <Results session={session} root={root} results={results} />}
    </div>
  );
}
