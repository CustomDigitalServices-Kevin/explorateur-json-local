import { useMemo, useState } from "react";
import { accessors, type Source } from "../core/expression";
import { losesPrecision } from "../core/format";
import { findAddress, locate, type JsonNode, type Located } from "../core/model";
import { tablePath } from "../core/table";
import { useLocale } from "../i18n/context";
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

function NearestTable({ root, selection }: { root: JsonNode; selection: Located }) {
  const node = useMemo(() => {
    const address = findAddress(root, tablePath(root, selection.path, selection.node));
    return (address && locate(root, address)?.node) ?? root;
  }, [root, selection]);
  return <TableView node={selection.node.kind === "array" ? selection.node : node} />;
}

interface Props {
  root: JsonNode;
  source: Source;
  selection: Located;
}

export function Result({ root, source, selection }: Props) {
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
      {view === "expression" && <ExpressionView source={source} selection={selection} />}
      {view === "schema" && <SchemaView node={selection.node} />}
      {view === "table" && <NearestTable root={root} selection={selection} />}
    </>
  );
}
