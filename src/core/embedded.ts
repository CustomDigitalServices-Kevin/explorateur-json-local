import type { JsonNode } from "./model";
import { parseJson } from "./parse";

/** Longer texts are not checked, so that a click stays immediate. */
const MAX_LENGTH = 1_000_000;

/** True when a text holds an object or a list, which the flow reads with json(). */
export function holdsJson(node: JsonNode) {
  if (node.kind !== "string" || node.value.length > MAX_LENGTH) return false;
  if (!/^\s*[[{]/.test(node.value)) return false;
  try {
    parseJson(node.value);
    return true;
  } catch {
    return false;
  }
}
