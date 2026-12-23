/** Parsed JSON that keeps what JSON.parse loses: number text, key order and repeated keys. */
export interface JsonMember {
  key: string;
  value: JsonNode;
}
export interface JsonObject {
  kind: "object";
  members: JsonMember[];
}
export interface JsonArray {
  kind: "array";
  items: JsonNode[];
}
export type JsonNode =
  | JsonObject
  | JsonArray
  | { kind: "string"; value: string }
  | { kind: "number"; raw: string }
  | { kind: "boolean"; value: boolean }
  | { kind: "null" };

export type Segment = string | number;
export type Path = readonly Segment[];

/** Child positions from the root. Unlike a path, it tells two members with the same key apart. */
export type Address = readonly number[];

export const limits = {
  /** Characters, and bytes for a file. */
  size: 10 * 1024 * 1024,
  nodes: 500_000,
  depth: 256,
};

export function childCount(node: JsonNode) {
  if (node.kind === "object") return node.members.length;
  return node.kind === "array" ? node.items.length : 0;
}

export function childAt(node: JsonNode, index: number) {
  if (node.kind === "array") {
    const item = node.items[index];
    return item ? { segment: index as Segment, node: item } : null;
  }
  const member = node.kind === "object" ? node.members[index] : undefined;
  return member ? { segment: member.key as Segment, node: member.value } : null;
}

/** The last member wins, as in JSON.parse. */
function lastIndexOfKey(node: JsonObject, key: string) {
  let index = node.members.length - 1;
  while (index >= 0 && node.members[index]?.key !== key) index--;
  return index;
}

export interface Located {
  node: JsonNode;
  path: Path;
  /** True when a later member with the same key hides this value, here or in a parent. */
  hidden: boolean;
}

export function locate(root: JsonNode, address: Address): Located | null {
  const path: Segment[] = [];
  let node = root;
  let hidden = false;
  for (const index of address) {
    const child = childAt(node, index);
    if (!child) return null;
    if (node.kind === "object") hidden ||= lastIndexOfKey(node, String(child.segment)) !== index;
    path.push(child.segment);
    node = child.node;
  }
  return { node, path, hidden };
}

/** Address of the value an expression would read. Null when a segment does not exist. */
export function findAddress(root: JsonNode, path: Path): Address | null {
  const address: number[] = [];
  let node = root;
  for (const segment of path) {
    let index = -1;
    if (node.kind === "object" && typeof segment === "string")
      index = lastIndexOfKey(node, segment);
    if (node.kind === "array" && typeof segment === "number") index = segment;
    const child = childAt(node, index);
    if (!child) return null;
    address.push(index);
    node = child.node;
  }
  return address;
}
