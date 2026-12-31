import { expect, test } from "vitest";
import { holdsJson } from "./embedded";

test("recognizes an object or a list written in a text", () => {
  const check = (value: string) => holdsJson({ kind: "string", value });
  expect([check('{"a":1}'), check(" \n[1]"), check("{}")]).toEqual([true, true, true]);
  for (const value of ["", "12", "null", '"a"', "{a:1}", "[1] fin", "[" + " ".repeat(1_000_000)]) {
    expect(check(value)).toBe(false);
  }
  expect(holdsJson({ kind: "object", members: [] })).toBe(false);
});
