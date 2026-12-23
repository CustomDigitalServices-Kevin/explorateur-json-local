import type { RootKind } from "./expression";
import { findAddress, type Address, type JsonNode, type Segment } from "./model";

export type Check =
  | { status: "found"; address: Address }
  /** "fails" is true when the missing step has no question mark: the flow stops with an error. */
  | { status: "missing"; at: string; fails: boolean; index: boolean }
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

/** Follows a path expression in the sample. The action name is not compared. */
export function checkExpression(expression: string, root: JsonNode, kind: RootKind): Check {
  const text = unwrap(expression);
  if (/^items?\(/.test(text)) return { status: "loop" };
  const source = ROOT.exec(text)?.[0];
  const steps = source === undefined ? null : readSteps(text.slice(source.length));
  if (source === undefined || !steps) return { status: "syntax" };
  const wholeOutput = source.startsWith("outputs(") && kind !== "composed";
  if (wholeOutput || source.startsWith("triggerOutputs(")) {
    // The sample is the body: headers and status code are not in it.
    if (steps.shift()?.segment !== "body") return { status: "syntax" };
  }
  const path: Segment[] = [];
  let address: Address = [];
  for (const step of steps) {
    path.push(step.segment);
    const next = findAddress(root, path);
    if (!next) {
      const index = typeof step.segment === "number";
      return { status: "missing", at: step.text, fails: !step.safe, index };
    }
    address = next;
  }
  return { status: "found", address };
}
