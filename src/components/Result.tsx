import { useMemo, useState } from "react";
import { accessors, type Source } from "../core/expression";
import { losesPrecision } from "../core/format";
import { locate, type Address, type JsonNode, type Located } from "../core/model";
import { tablePath } from "../core/table";
import { useLocale } from "../i18n/context";
import type { DraftProps } from "../ui/draft";
import { describeNode } from "./describe";
import { ExpressionView } from "./ExpressionView";
import { SchemaView } from "./SchemaView";
import { TableView } from "./TableView";

const VIEWS = ["expression", "schema", "table"] as const;
type View = (typeof VIEWS)[number];
const SHOWN_CHARACTERS = 2000;

function Selected({ selection }: { selection: Located }) {
  const { t } = useLocale();
  const { node, path, hidden } = selection;
  const text =
    node.kind === "string"
      ? node.value.slice(0, SHOWN_CHARACTERS) || t.result.empty
      : describeNode(node, t, SHOWN_CHARACTERS);
  return (
    <div className="selected-value" role="status" data-testid="selected">
      <p className="code-label">{t.result.selected}</p>
      <p className="code">{accessors(path) || t.tree.root}</p>
      <p className="value">{text}</p>
      {hidden && <p className="warning">{t.result.hidden}</p>}
      {node.kind === "number" && losesPrecision(node.raw) && (
        <p className="warning" data-testid="precision">
          {t.result.precision}
        </p>
      )}
    </div>
  );
}

function NearestTable({ root, selection, address }: Omit<Props, "source" | keyof DraftProps>) {
  const node = useMemo(() => {
    // By address: with a repeated key, the path would lead to another value.
    const { length } = tablePath(root, selection.path, selection.node);
    return locate(root, address.slice(0, length))?.node ?? root;
  }, [root, selection, address]);
  return <TableView node={selection.node.kind === "array" ? selection.node : node} />;
}

interface Props extends DraftProps {
  root: JsonNode;
  source: Source;
  selection: Located;
  address: Address;
}

export function Result({ root, source, selection, address, ...draft }: Props) {
  const { t } = useLocale();
  const [view, setView] = useState<View>("expression");
  return (
    <>
      <Selected selection={selection} />
      <div role="group" aria-label={t.result.views} className="views">
        {VIEWS.map((item) => (
          <button
            key={item}
            data-testid={"view-" + item}
            aria-pressed={item === view}
            onClick={() => {
              setView(item);
            }}
          >
            {t.result[item]}
          </button>
        ))}
      </div>
      {view === "expression" && (
        <ExpressionView root={root} source={source} selection={selection} {...draft} />
      )}
      {view === "schema" && <SchemaView node={selection.node} />}
      {view === "table" && <NearestTable root={root} selection={selection} address={address} />}
    </>
  );
}
