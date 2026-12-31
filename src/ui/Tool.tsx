import { useState } from "react";
import { Checker } from "../components/Checker";
import { Input } from "../components/Input";
import { Result } from "../components/Result";
import { Search } from "../components/Search";
import { SourceFields } from "../components/SourceFields";
import { Tree } from "../components/Tree";
import type { Source } from "../core/expression";
import { useLocale } from "../i18n/context";
import "./tool.css";
import { useDocument } from "./useDocument";

export function Tool() {
  const { t } = useLocale();
  const session = useDocument();
  const [source, setSource] = useState<Source>({ root: "body", action: "HTTP" });
  const { parsed, selection } = session;
  return (
    <>
      <Input session={session} />
      {parsed && selection && (
        <div className="explorer">
          <section aria-labelledby="tree-heading">
            <h2 id="tree-heading">
              <span className="step">2</span>
              {t.tree.heading}
            </h2>
            <Search session={session} root={parsed.root} />
            <Tree session={session} root={parsed.root} />
            <Checker session={session} root={parsed.root} kind={source.root} />
          </section>
          <section aria-labelledby="result-heading">
            <h2 id="result-heading">
              <span className="step">3</span>
              {t.source.heading}
            </h2>
            <SourceFields source={source} onChange={setSource} />
            <Result
              root={parsed.root}
              source={source}
              selection={selection}
              address={session.address}
            />
          </section>
        </div>
      )}
    </>
  );
}
