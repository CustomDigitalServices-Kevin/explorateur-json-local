import { expect, test } from "vitest";
import { listIssues } from "./lists";
import { findAddress, locate, type Path } from "./model";
import { parseJson } from "./parse";

const NONE = { mixed: false, noList: false };
function issues(text: string, path: Path) {
  const { root } = parseJson(text);
  const node = locate(root, findAddress(root, path) ?? [])?.node ?? root;
  return listIssues(root, path, node);
}

test("reports items on which the property of the loop cannot be read", () => {
  const mixed = '{"value":[{"id":1},"scalar",[2],{"id":3}]}';
  expect(issues(mixed, ["value", 0, "id"])).toEqual({ ...NONE, mixed: true });
  expect(issues(mixed, ["value"])).toEqual({ ...NONE, mixed: true });
  // A null item gives null with a question mark: the flow goes on.
  expect(issues('{"value":[{"id":1},null,{}]}', ["value", 0, "id"])).toEqual(NONE);
  expect(issues('{"value":[1,"a",null]}', ["value", 0])).toEqual(NONE);
  expect(issues('{"value":{"id":1}}', ["value", "id"])).toEqual(NONE);
});

test("reports a nested list that another item does not have", () => {
  const partial = '[{"lignes":[{"p":1}]},{"lignes":null},{}]';
  expect(issues(partial, [0, "lignes"])).toEqual({ ...NONE, noList: true });
  expect(issues(partial, [0, "lignes", 0, "p"])).toEqual({ ...NONE, noList: true });
  expect(issues('[{"lignes":[{"p":1}]},{"lignes":[]}]', [0, "lignes", 0, "p"])).toEqual(NONE);
  expect(issues("[[1],[2]]", [0, 0])).toEqual(NONE);
  expect(issues("[[1],2]", [0, 0])).toEqual({ ...NONE, noList: true });
});
