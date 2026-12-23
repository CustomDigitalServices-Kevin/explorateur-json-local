import { childAt, childCount, type Address, type JsonNode, type Segment } from "./model";

export type SearchScope = "all" | "keys" | "values";
export const MAX_RESULTS = 100;

/** Ignores case and accents. */
export function fold(text: string) {
  const lower = text.toLowerCase();
  return /[^\0-\x7f]/.test(lower) ? lower.normalize("NFD").replace(/\p{M}/gu, "") : lower;
}

function valueText(node: JsonNode) {
  if (node.kind === "string") return node.value;
  if (node.kind === "number") return node.raw;
  if (node.kind === "boolean") return String(node.value);
  return node.kind === "null" ? "null" : null;
}

interface Search {
  query: string;
  scope: SearchScope;
  results: Address[];
  address: number[];
}

function matches({ query, scope }: Search, segment: Segment | null, node: JsonNode) {
  if (scope !== "values" && typeof segment === "string" && fold(segment).includes(query)) {
    return true;
  }
  const value = scope === "keys" ? null : valueText(node);
  return value !== null && fold(value).includes(query);
}

function visit(search: Search, segment: Segment | null, node: JsonNode) {
  // One more than the limit proves that there are others.
  if (search.results.length > MAX_RESULTS) return;
  if (matches(search, segment, node)) search.results.push([...search.address]);
  const count = childCount(node);
  for (let index = 0; index < count; index++) {
    const child = childAt(node, index);
    if (!child) return;
    search.address.push(index);
    visit(search, child.segment, child.node);
    search.address.pop();
  }
}

export function search(root: JsonNode, query: string, scope: SearchScope) {
  const state: Search = { query: fold(query.trim()), scope, results: [], address: [] };
  if (state.query) visit(state, null, root);
  return { results: state.results.slice(0, MAX_RESULTS), more: state.results.length > MAX_RESULTS };
}
