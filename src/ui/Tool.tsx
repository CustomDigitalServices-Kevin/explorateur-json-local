import { useState } from "react";
import { Checker } from "../components/Checker";
import { Envelope } from "../components/Envelope";
import { Input } from "../components/Input";
import { Result } from "../components/Result";
import { Search } from "../components/Search";
import { SourceFields } from "../components/SourceFields";
import { Tree } from "../components/Tree";
import type { Source } from "../core/expression";
import { useLocale } from "../i18n/context";
import "./tool.css";
import { EMPTY_DRAFT, type Draft } from "./draft";
import { useDocument } from "./useDocument";

const DEFAULT_SOURCE: Source = { root: "body", action: "HTTP" };

export function Tool() {
  const { t } = useLocale();
  const session = useDocument();
  const [source, setSource] = useState(DEFAULT_SOURCE);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const { parsed, selection } = session;
  const drafts = {
    draft,
    onDraft: (change: Partial<Draft>) => {
      setDraft((current) => ({ ...current, ...change }));
    },
  };
  return (
    <>
      <Input
        session={session}
        onClear={() => {
          setDraft(EMPTY_DRAFT);
          setSource(DEFAULT_SOURCE);
        }}
      />
      {parsed && selection && (
        <div className="explorer">
          <section aria-labelledby="tree-heading">
            <h2 id="tree-heading">
              <span className="step">2</span>
              {t.tree.heading}
            </h2>
            <Search session={session} root={parsed.root} {...drafts} />
            <Tree session={session} root={parsed.root} />
            <Checker session={session} root={parsed.root} kind={source.root} {...drafts} />
          </section>
          <section aria-labelledby="result-heading">
            <h2 id="result-heading">
              <span className="step">3</span>
              {t.source.heading}
            </h2>
            <SourceFields source={source} onChange={setSource} />
            <Envelope session={session} root={parsed.root} kind={source.root} />
            <Result
              root={parsed.root}
              source={source}
              selection={selection}
              address={session.address}
              {...drafts}
            />
          </section>
        </div>
      )}
    </>
  );
}
