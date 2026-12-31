import type { JsonNode, Path } from "./model";

/** How the flow reads the response. "composed" is an action whose whole output is the JSON. */
export type RootKind = "body" | "outputs" | "composed" | "trigger";
export interface Source {
  root: RootKind;
  action: string;
}

export const MAX_NAME = 80;
/** Limit published for one expression in Power Automate. */
export const MAX_EXPRESSION = 8192;
/** Characters the Logic Apps designer refuses in an action name. See docs/sources.md. */
const REFUSED = [":", "#", "<", ">", "%", "&", "\\", "?", "/"];

/** The designer only replaces spaces. Every other character stays. */
export function toReference(name: string) {
  return name.replaceAll(" ", "_");
}

export function checkName(name: string) {
  return {
    empty: name.trim() === "",
    tooLong: name.length > MAX_NAME,
    refused: REFUSED.filter((character) => name.includes(character)),
  };
}

function quote(text: string) {
  return "'" + text.replaceAll("'", "''") + "'";
}

export function sourceExpression({ root, action }: Source) {
  if (root === "trigger") return "triggerBody()";
  const name = quote(toReference(action));
  if (root === "body") return `body(${name})`;
  return `outputs(${name})` + (root === "outputs" ? "?['body']" : "");
}

export function accessors(path: Path) {
  return path
    .map((segment) => "?[" + (typeof segment === "number" ? String(segment) : quote(segment)) + "]")
    .join("");
}

export function pathExpression(source: Source, path: Path) {
  return sourceExpression(source) + accessors(path);
}

export interface LoopStep {
  name: string;
  /** What the "Apply to each" action receives. */
  input: string;
}
export interface LoopPlan {
  loops: LoopStep[];
  /** Reads the selected value inside the innermost loop. */
  value: string;
  /** One expression per property, when the selection is a list of objects. */
  fields: { key: string; expression: string }[];
  /** Without a loop. Only for one list: nested lists need their outer loop. */
  select: { from: string; map: string } | null;
  first: string | null;
}

/** Action names are unique whatever their case. */
function comparable(name: string) {
  return toReference(name).toUpperCase();
}

/** Each loop gets its own name, or items() could not tell them apart. */
export function loopNames(custom: readonly string[], base: string, count: number) {
  const taken = new Set(custom.map((name) => comparable(name)));
  return Array.from({ length: count }, (_, level) => {
    const typed = custom[level] ?? "";
    if (typed.trim()) return typed;
    const numbered = (number: number) => (number > 1 ? `${base} ${String(number)}` : base);
    let number = level + 1;
    while (taken.has(comparable(numbered(number)))) number++;
    const name = numbered(number);
    taken.add(comparable(name));
    return name;
  });
}

/** True when another loop has the same name: items() would read the wrong one. */
export function isRepeated(names: readonly string[], level: number) {
  const name = comparable(names[level] ?? "");
  return names.some((other, index) => index !== level && comparable(other) === name);
}

/** More properties than this are not listed. */
export const MAX_FIELDS = 50;

function itemKeys(list: JsonNode) {
  const keys = new Set<string>();
  for (const item of list.kind === "array" ? list.items : []) {
    if (item.kind === "object") for (const { key } of item.members) keys.add(key);
    if (keys.size >= MAX_FIELDS) break;
  }
  return [...keys].slice(0, MAX_FIELDS);
}

/** Number of nested lists between the root and the selection, the selection included. */
export function loopDepth(path: Path, node: JsonNode) {
  return path.filter((part) => typeof part === "number").length + (node.kind === "array" ? 1 : 0);
}

export function planLoops(source: Source, path: Path, node: JsonNode, names: readonly string[]) {
  const loops: LoopStep[] = [];
  let current = sourceExpression(source);
  let itemPath = "";
  const enter = () => {
    const name = toReference(names[loops.length] ?? "");
    loops.push({ name, input: current });
    current = `items(${quote(name)})`;
    itemPath = "";
  };
  for (const segment of path) {
    if (typeof segment === "number") enter();
    else {
      current += accessors([segment]);
      itemPath += accessors([segment]);
    }
  }
  if (node.kind === "array") enter();
  const [only] = loops;
  if (!only) return null;
  const single = loops.length === 1;
  const plan: LoopPlan = {
    loops,
    value: current,
    fields: itemKeys(node).map((key) => ({ key, expression: current + accessors([key]) })),
    select: single ? { from: only.input, map: "item()" + itemPath } : null,
    first: single ? `if(empty(${only.input}), null, first(${only.input})${itemPath})` : null,
  };
  return plan;
}
