import { preview } from "../core/format";
import { childCount, type JsonNode } from "../core/model";
import { fill } from "../i18n/fill";
import type { Messages } from "../i18n/messages";

/** Short text for a value: its content, or the size of an object or a list. */
export function describeNode(node: JsonNode, t: Messages, max = 80) {
  const count = childCount(node);
  if (node.kind === "object") {
    return count === 0 ? t.tree.emptyObject : fill(t.tree.object, { count });
  }
  if (node.kind === "array") {
    return count === 0 ? t.tree.emptyArray : fill(t.tree.array, { count });
  }
  return preview(node, max);
}
