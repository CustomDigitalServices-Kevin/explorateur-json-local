import { expect, test } from "vitest";
import recorded from "../../acceptance/engine-paths.json";
import { checkExpression, type Check } from "./evaluate";
import { formatJson } from "./format";
import { locate } from "./model";
import { parseJson } from "./parse";

const { root } = parseJson(JSON.stringify(recorded.body));

/** What the check promises, in the words of the engine: a value, null or an error. */
function promise(check: Check) {
  if (check.status === "missing") return { value: null };
  if (check.status === "fails" || check.status === "wrongStep") return { error: true };
  if (check.status !== "found") return { status: check.status };
  const node = locate(root, check.address)?.node;
  return { value: node && (JSON.parse(formatJson(node)) as unknown) };
}

// The expected results were recorded from the Logic Apps engine. See docs/sources.md.
test.each(recorded.cases)("agrees with the engine on $expression", ({ expression, ...result }) => {
  const check = checkExpression(expression, root, "body");
  // Headers are not in the sample: the tool says so instead of guessing.
  if (expression.includes("headers")) expect(check.status).toBe("notBody");
  else expect(promise(check)).toEqual(result);
});
