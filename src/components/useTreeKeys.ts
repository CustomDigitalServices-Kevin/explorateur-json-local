import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { setOpen, setPage, type TreeRow } from "../core/tree";
import type { DocumentSession } from "../ui/useDocument";

export const domId = (id: string) => "json-" + id;

/** Row to focus for a movement key, following the ARIA tree pattern. */
function target(key: string, rows: readonly TreeRow[], index: number) {
  const row = rows[index];
  if (key === "ArrowDown") return rows[index + 1];
  if (key === "ArrowUp") return rows[index - 1];
  if (key === "Home") return rows[0];
  if (key === "End") return rows.at(-1);
  if (key === "ArrowRight" && row?.type === "node" && row.expanded) return rows[index + 1];
  if (key === "ArrowLeft" && row) {
    let parent = index - 1;
    while ((rows[parent]?.level ?? 0) >= row.level) parent--;
    return rows[parent];
  }
  return undefined;
}

export function useTreeKeys(session: DocumentSession, rows: readonly TreeRow[]) {
  const [wanted, setWanted] = useState("root");
  const moveFocus = useRef(false);
  const index = Math.max(
    0,
    rows.findIndex(({ id }) => id === wanted),
  );
  const active = rows[index]?.id ?? "root";
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    document.getElementById(domId(active))?.focus();
  });

  function focus(id: string) {
    moveFocus.current = true;
    setWanted(id);
  }
  function toggle(row: TreeRow) {
    if (row.type !== "node" || row.expanded === null) return;
    session.setTree((state) => setOpen(state, row.id, !row.expanded));
  }
  function activate(row: TreeRow) {
    if (row.type === "page") {
      session.setTree((state) => setPage(state, row.parent, row.page));
      const first = (row.from - 1).toString();
      focus(row.parent === "root" ? first : row.parent + "." + first);
      return;
    }
    focus(row.id);
    session.select(row.address);
    if (row.expanded === false) toggle(row);
  }
  function onKeyDown(event: KeyboardEvent) {
    const row = rows[index];
    if (!row || event.ctrlKey || event.altKey || event.metaKey) return;
    const { key } = event;
    if (key === "Enter" || key === " ") activate(row);
    else if (row.type === "node" && key === "ArrowRight" && row.expanded === false) toggle(row);
    else if (row.type === "node" && key === "ArrowLeft" && row.expanded) toggle(row);
    else if (/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(key)) {
      const next = target(key, rows, index);
      if (next) focus(next.id);
    } else return;
    event.preventDefault();
  }
  return { active, setActive: setWanted, activate, toggle, onKeyDown };
}
