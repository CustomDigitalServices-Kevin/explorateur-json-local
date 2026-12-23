import { useEffect, useMemo, useRef } from "react";
import { locate, type JsonNode } from "../core/model";
import { rowId, visibleRows, type TreeRow } from "../core/tree";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";
import type { DocumentSession } from "../ui/useDocument";
import { describeNode } from "./describe";
import { domId, useTreeKeys } from "./useTreeKeys";

/** Deeper rows keep this indent, or they would leave the visible area. */
const MAX_INDENT = 24;

interface RowProps {
  row: TreeRow;
  active: boolean;
  selected: boolean;
  shadowed: boolean;
  activate: (row: TreeRow) => void;
  toggle: (row: TreeRow) => void;
}

function NodeLabel({ row, shadowed }: { row: TreeRow & { type: "node" }; shadowed: boolean }) {
  const { t } = useLocale();
  const { node, segment } = row;
  const container = node.kind === "object" || node.kind === "array";
  return (
    <span>
      <span className={"tree-key" + (typeof segment === "number" ? " index" : "")}>
        {segment === null
          ? t.tree.root
          : typeof segment === "number"
            ? `[${String(segment)}]`
            : segment}
      </span>
      {": "}
      <span className={container ? "tree-size" : "tree-value " + node.kind}>
        {describeNode(node, t)}
      </span>
      {shadowed && <span className="tree-size"> ({t.tree.duplicate})</span>}
    </span>
  );
}

function Row({ row, active, selected, shadowed, activate, toggle }: RowProps) {
  const { t, language } = useLocale();
  const expanded = row.type === "node" ? row.expanded : null;
  const number = (value: number) => value.toLocaleString(language);
  return (
    <div
      id={domId(row.id)}
      role="treeitem"
      className={"tree-row" + (row.type === "page" ? " page" : "")}
      aria-level={row.level}
      aria-posinset={row.position}
      aria-setsize={row.size}
      aria-expanded={expanded ?? undefined}
      aria-selected={selected}
      tabIndex={active ? 0 : -1}
      style={{ paddingInlineStart: `${String(Math.min(row.level - 1, MAX_INDENT) * 1.1)}rem` }}
      onClick={() => {
        activate(row);
      }}
    >
      <span
        className="tree-toggle"
        aria-hidden="true"
        onClick={(event) => {
          if (expanded === null) return;
          event.stopPropagation();
          toggle(row);
        }}
      >
        {expanded === null ? "" : expanded ? "\u25be" : "\u25b8"}
      </span>
      {row.type === "node" ? (
        <NodeLabel row={row} shadowed={shadowed} />
      ) : (
        fill(t.tree.page, {
          from: number(row.from),
          to: number(row.to),
          total: number(row.total),
        })
      )}
    </div>
  );
}

export function Tree({ session, root }: { session: DocumentSession; root: JsonNode }) {
  const { t } = useLocale();
  const box = useRef<HTMLDivElement>(null);
  const rows = useMemo(() => visibleRows(root, session.tree), [root, session.tree]);
  const keys = useTreeKeys(session, rows);
  const selected = rowId(session.address);
  const { setActive } = keys;
  // A search result or a checked expression can select a row far away in the box.
  useEffect(() => {
    setActive(selected);
    const row = document.getElementById(domId(selected));
    if (!box.current || !row) return;
    const top = row.offsetTop - box.current.scrollTop;
    if (top >= 0 && top + row.offsetHeight <= box.current.clientHeight) return;
    box.current.scrollTop = row.offsetTop - box.current.clientHeight / 2;
  }, [selected, setActive]);
  const repeated = (session.parsed?.duplicateCount ?? 0) > 0;
  return (
    <>
      <p id="tree-help" className="hint">
        {t.tree.help}
      </p>
      <div
        ref={box}
        role="tree"
        className="scroll tree"
        data-testid="tree"
        aria-label={t.tree.label}
        aria-describedby="tree-help"
        onKeyDown={keys.onKeyDown}
      >
        {rows.map((row) => (
          <Row
            key={row.id}
            row={row}
            active={row.id === keys.active}
            selected={row.type === "node" && row.id === selected}
            shadowed={repeated && row.type === "node" && !!locate(root, row.address)?.hidden}
            activate={keys.activate}
            toggle={keys.toggle}
          />
        ))}
      </div>
    </>
  );
}
