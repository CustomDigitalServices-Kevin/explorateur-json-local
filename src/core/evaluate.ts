import type { RootKind } from "./expression";
import { findAddress, locate, type Address, type JsonNode, type Segment } from "./model";

export type Check =
  | { status: "found"; address: Address }
  /**
   * "fails": the missing step, or a later one applied to its null, has no question mark. The flow
   * stops with an error at that step, given by "at".
   */
  | { status: "missing"; at: string; fails: boolean; index: boolean }
  /** A property read on a list or a text, or an index on an object: no source gives the result. */
  | { status: "unproven"; at: string }
  | { status: "loop" }
  | { status: "syntax" };

interface Step {
  segment: Segment;
  safe: boolean;
  text: string;
}

const ROOT = /^(?:(?:body|outputs)\('(?:[^']|'')*'\)|triggerBody\(\)|triggerOutputs\(\))/;
const STEP = /(\?)?\[(?:'((?:[^']|'')*)'|(\d+))\]/y;

function readSteps(text: string) {
  const steps: Step[] = [];
  let offset = 0;
  while (offset < text.length) {
    STEP.lastIndex = offset;
    const match = STEP.exec(text);
    if (!match) return null;
    const [all, safe, key, index] = match;
    const segment = key === undefined ? Number(index) : key.replaceAll("''", "'");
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

/** The steps under the body. The designer also writes "body/value" in a single step. */
function underBody([first, ...rest]: Step[], root: JsonNode): Step[] | null {
  if (first?.segment === "body") return rest;
  if (typeof first?.segment !== "string" || !first.segment.startsWith("body/")) return null;
  const name = first.segment.slice("body/".length);
  const names = findAddress(root, [name]) ? [name] : name.split("/");
  return [...names.map((segment) => ({ ...first, segment })), ...rest];
}

/** True when Microsoft documents what a missing step gives: null, or no such item in a list. */
function isDocumented(parent: JsonNode | undefined, segment: Segment) {
  if (parent?.kind === "null") return true;
  return parent?.kind === (typeof segment === "number" ? "array" : "object");
}

/** Follows a path expression in the sample. The action name is not compared. */
export function checkExpression(expression: string, root: JsonNode, kind: RootKind): Check {
  const text = unwrap(expression);
  if (/^items?\(/.test(text)) return { status: "loop" };
  const source = ROOT.exec(text)?.[0];
  let steps = source === undefined ? null : readSteps(text.slice(source.length));
  if (source === undefined || !steps) return { status: "syntax" };
  const wholeOutput = source.startsWith("outputs(") && kind !== "composed";
  if (wholeOutput || source.startsWith("triggerOutputs(")) {
    // The sample is the body: headers and status code are not in it.
    steps = underBody(steps, root);
    if (!steps) return { status: "syntax" };
  }
  const path: Segment[] = [];
  let address: Address = [];
  for (const [position, step] of steps.entries()) {
    path.push(step.segment);
    const next = findAddress(root, path);
    if (!next) {
      const index = typeof step.segment === "number";
      const unsafe = steps.slice(position).find((item) => !item.safe);
      if (!unsafe && !isDocumented(locate(root, address)?.node, step.segment)) {
        return { status: "unproven", at: step.text };
      }
      return { status: "missing", at: (unsafe ?? step).text, fails: unsafe !== undefined, index };
    }
    address = next;
  }
  return { status: "found", address };
}
