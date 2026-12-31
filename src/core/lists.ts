import { findAddress, locate, type JsonNode, type Path } from "./model";

/** Why a loop that suits the selected value would stop on another item of the sample. */
export interface ListIssues {
  /** A property is read on an item that is a list or a plain value. */
  mixed: boolean;
  /** A nested list is absent, null or not a list in another item. */
  noList: boolean;
}

function nodeAt(root: JsonNode, path: Path) {
  const address = findAddress(root, path);
  return address && locate(root, address)?.node;
}

/** The items read by the loops that lead to a list, whatever their number. */
function everyItem(root: JsonNode, path: Path) {
  let nodes: (JsonNode | null)[] = [root];
  for (const segment of path) {
    nodes = nodes.flatMap((node) => {
      if (typeof segment === "number") return node?.kind === "array" ? node.items : [];
      return [(node && nodeAt(node, [segment])) ?? null];
    });
  }
  return nodes;
}

export function listIssues(root: JsonNode, path: Path, node: JsonNode): ListIssues {
  const issues = { mixed: false, noList: false };
  const inspect = (items: readonly (JsonNode | null)[], next: string | number) => {
    if (typeof next === "number") issues.noList ||= items.some((item) => item?.kind !== "array");
    else issues.mixed ||= items.some((item) => !["object", "null"].includes(item?.kind ?? "null"));
  };
  const loop = path.findIndex((segment) => typeof segment === "number");
  path.forEach((segment, position) => {
    if (loop >= 0 && position > loop) inspect(everyItem(root, path.slice(0, position)), segment);
  });
  if (node.kind !== "array") return issues;
  if (loop >= 0) inspect(everyItem(root, path), 0);
  if (node.items.some((item) => item.kind === "object")) inspect(node.items, "");
  return issues;
}
