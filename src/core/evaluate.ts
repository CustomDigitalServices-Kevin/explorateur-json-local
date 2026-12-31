import type { RootKind } from "./expression";
import { childAt, locate, type Address, type JsonNode, type JsonObject } from "./model";

export type Check =
  | { status: "found"; address: Address }
  /** The missing step has a question mark, and so does the next one: the expression gives null. */
  | { status: "missing"; at: string; index: boolean }
  /** The missing step, or the one applied to its null, has no question mark. */
  | { status: "fails"; at: string }
  /** A property read on a list or a text, or an index on an object. A question mark does not help. */
  | { status: "wrongStep"; at: string }
  | { status: "loop" }
  /** Headers or status code: the sample only holds the body. */
  | { status: "notBody" }
  | { status: "syntax" };

interface Step {
  segment: string | number;
  safe: boolean;
  text: string;
}

const ROOT = /^(?:(?:body|outputs)\(\s*'(?:[^']|'')*'\s*\)|trigger(?:Body|Outputs)\(\s*\))/i;
const STEP = /(\?)?(?:\[\s*(?:'((?:[^']|'')*)'|(\d+))\s*\]|\.([A-Za-z_]\w*))/y;

function readSteps(text: string) {
  const steps: Step[] = [];
  let offset = 0;
  while (offset < text.length) {
    STEP.lastIndex = offset;
    const match = STEP.exec(text);
    if (!match) return null;
    const [all, safe, quoted, index, name] = match;
    const segment = quoted?.replaceAll("''", "'") ?? name ?? Number(index);
    steps.push({ segment, safe: safe !== undefined, text: all });
    offset += all.length;
  }
  return steps;
}

/** Removes "@", "@{...}" and spaces around an expression copied from a flow. */
function unwrap(expression: string) {
  const text = expression.trim();
  if (text.startsWith("@{") && text.endsWith("}")) return text.slice(2, -1).trim();
  return text.startsWith("@") ? text.slice(1) : text;
}

const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\ufeff]/g;

function compose(text: string) {
  const visible = text.replace(INVISIBLE, "");
  return visible.replace(/[^\uff00-\uffef]+/g, (part) => part.normalize("NFKC"));
}

/**
 * Case, Unicode composition and invisible characters are ignored, one letter for one: "ß" is not
 * "SS", nor "ı" "I", nor a full-width letter the usual one.
 */
function fold(text: string) {
  const composed = /[^\0-\x7f]/.test(text) ? compose(text) : text;
  return composed.replace(/[^\0-\x7f]|[a-z]+/g, (part) => {
    const upper = part.toUpperCase();
    return upper.length !== part.length || (part > "\x7f" && upper < "\x7f") ? part : upper;
  });
}

/** The exact name first, then the first name that only differs by its case. */
function findMember({ members }: JsonObject, name: string) {
  for (let index = members.length - 1; index >= 0; index--) {
    if (members[index]?.key === name) return index;
  }
  const folded = fold(name);
  return members.findIndex(({ key }) => fold(key) === folded);
}

/** Without a property of that name, "a/b" reads b in a. Lists are not entered. */
function findPath(node: JsonObject, name: string): Address | null {
  const direct = findMember(node, name);
  if (direct >= 0) return [direct];
  if (!name.includes("/")) return null;
  const address: number[] = [];
  let current: JsonNode | undefined = node;
  for (const part of name.split("/")) {
    const index: number = current?.kind === "object" ? findMember(current, part) : -1;
    if (!current || index < 0) return null;
    address.push(index);
    current = childAt(current, index)?.node;
  }
  return address;
}

/** Address of the step under the node. Null = nothing there. Undefined = the step cannot be read. */
function follow(node: JsonNode, segment: Step["segment"]): Address | null | undefined {
  if (node.kind === "object" && typeof segment === "string") return findPath(node, segment);
  if (node.kind === "array" && typeof segment === "number") {
    return segment < node.items.length ? [segment] : null;
  }
  return node.kind === "null" ? null : undefined;
}

function walk(root: JsonNode, steps: readonly Step[]): Check {
  let address: Address = [];
  for (const [position, { segment, text }] of steps.entries()) {
    const node = locate(root, address)?.node ?? root;
    const next = follow(node, segment);
    if (next === undefined) return { status: "wrongStep", at: text };
    if (next === null) {
      // On a null, a question mark ends the reading: the engine ignores the steps after it.
      const rest = steps.slice(position, node.kind === "null" ? position + 1 : position + 2);
      const unsafe = rest.find((step) => !step.safe);
      if (unsafe) return { status: "fails", at: unsafe.text };
      return { status: "missing", at: text, index: typeof segment === "number" };
    }
    address = [...address, ...next];
  }
  return { status: "found", address };
}

/** The sample is the body: headers and status code are not in it. */
function readsBody(step: Step | undefined) {
  return typeof step?.segment === "string" && /^body(?:\/|$)/i.test(step.segment);
}

/**
 * Follows a path expression in the sample, as the Logic Apps engine does: see docs/sources.md.
 * The action name is not compared.
 */
export function checkExpression(expression: string, root: JsonNode, kind: RootKind): Check {
  const text = unwrap(expression);
  if (/^items?\(/i.test(text)) return { status: "loop" };
  const source = ROOT.exec(text)?.[0];
  const steps = source === undefined ? null : readSteps(text.slice(source.length));
  if (source === undefined || !steps) return { status: "syntax" };
  const wholeOutput = /^outputs/i.test(source) && kind !== "composed";
  if (!wholeOutput && !/^triggerOutputs/i.test(source)) return walk(root, steps);
  if (!steps[0]) return { status: "syntax" };
  if (!readsBody(steps[0])) return { status: "notBody" };
  const check = walk({ kind: "object", members: [{ key: "body", value: root }] }, steps);
  return check.status === "found" ? { ...check, address: check.address.slice(1) } : check;
}
