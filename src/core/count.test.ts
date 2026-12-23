import { expect, test } from "vitest";
import { countCharacters } from "./count";

test("counts code points, not UTF-16 units", () => {
  expect(countCharacters("é😀")).toBe(2);
  expect(countCharacters("")).toBe(0);
});
