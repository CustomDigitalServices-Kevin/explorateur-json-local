import { childAt, childCount, type Address, type JsonNode, type Segment } from "./model";

/** Children shown at once in one object or list. */
export const PAGE = 100;

export interface TreeState {
  open: ReadonlySet<string>;
  /** Page shown in each long container. */
  pages: ReadonlyMap<string, number>;
}

interface Position {
  id: string;
  address: Address;
  level: number;
  position: number;
  size: number;
}
export type TreeRow = Position &
  (
    | { type: "node"; node: JsonNode; segment: Segment | null; expanded: boolean | null }
    /** Moves the parent container to another page. */
    | { type: "page"; parent: string; page: number; from: number; to: number; total: number }
  );

export function rowId(address: Address) {
  return address.length === 0 ? "root" : address.join(".");
}

export const initialTree: TreeState = { open: new Set(["root"]), pages: new Map() };

function pageRow(address: Address, page: number, total: number, position: number, size: number) {
  const parent = rowId(address);
  return {
    type: "page",
    id: parent + (position === 1 ? ":previous" : ":next"),
    parent,
    address,
    page,
    from: page * PAGE + 1,
    to: Math.min(total, (page + 1) * PAGE),
    total,
    level: address.length + 2,
    position,
    size,
  } satisfies TreeRow;
}

function pushChildren(node: JsonNode, address: Address, state: TreeState, rows: TreeRow[]) {
  const total = childCount(node);
  // An edit can shorten the list below the page that was shown.
  const last = Math.max(0, Math.ceil(total / PAGE) - 1);
  const page = Math.min(last, state.pages.get(rowId(address)) ?? 0);
  const from = page * PAGE;
  const to = Math.min(total, from + PAGE);
  const before = page > 0 ? 1 : 0;
  const size = to - from + before + (to < total ? 1 : 0);
  if (before) rows.push(pageRow(address, page - 1, total, 1, size));
  for (let index = from; index < to; index++) {
    const child = childAt(node, index);
    if (!child) break;
    const place = { position: index - from + before + 1, size };
    pushNode(child.node, child.segment, [...address, index], place, state, rows);
  }
  if (to < total) rows.push(pageRow(address, page + 1, total, size, size));
}

function pushNode(
  node: JsonNode,
  segment: Segment | null,
  address: Address,
  place: { position: number; size: number },
  state: TreeState,
  rows: TreeRow[],
) {
  const id = rowId(address);
  const expanded = childCount(node) > 0 ? state.open.has(id) : null;
  rows.push({
    type: "node",
    id,
    address,
    node,
    segment,
    expanded,
    level: address.length + 1,
    ...place,
  });
  if (expanded) pushChildren(node, address, state, rows);
}

/** Flat list of the rows to draw, in reading order. */
export function visibleRows(root: JsonNode, state: TreeState) {
  const rows: TreeRow[] = [];
  pushNode(root, null, [], { position: 1, size: 1 }, state, rows);
  return rows;
}

export function setOpen(state: TreeState, id: string, open: boolean): TreeState {
  const next = new Set(state.open);
  if (open) next.add(id);
  else next.delete(id);
  return { ...state, open: next };
}

export function setPage(state: TreeState, id: string, page: number): TreeState {
  return { ...state, pages: new Map(state.pages).set(id, page) };
}

/** Opens every parent, on the page that holds the target. */
export function reveal(state: TreeState, address: Address): TreeState {
  const open = new Set(state.open);
  const pages = new Map(state.pages);
  address.forEach((index, depth) => {
    const parent = rowId(address.slice(0, depth));
    open.add(parent);
    pages.set(parent, Math.floor(index / PAGE));
  });
  return { open, pages };
}
