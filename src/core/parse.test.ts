import { expect, test } from "vitest";
import { JsonError, excerpt, positionAt } from "./errors";
import { decodeText } from "./decode";
import { formatJson, losesPrecision, preview } from "./format";
import { limits } from "./model";
import { normalizeInput, parseJson, parseJsonInSlices } from "./parse";

function failure(text: string) {
  try {
    parseJson(text);
  } catch (error) {
    if (!(error instanceof JsonError)) throw error;
    const position = error.offset === null ? null : positionAt(text, error.offset);
    return [error.code, position?.line, position?.column];
  }
  return ["accepted"];
}

const VALID = [
  '{"a":[1,-0,2.5e+10,true,false,null,"é\\u00e9\\n\\/\\"\\\\\\b\\f\\r\\t"],"":{},"b":[]}',
  " [ ] ",
  '"text"',
  "0",
  "\t\r\n null ",
  '{"a":{"b":[[],[{}]]}}',
  '"\\ud83d\\ude00 \\ud800"',
];
const INVALID = [
  "",
  "{",
  "[1,]",
  "[,1]",
  "{,}",
  '{"a"}',
  '{"a":}',
  "[1 2]",
  "[1}",
  "01",
  "1.",
  ".5",
  "+1",
  "-",
  "1e",
  "0x10",
  "tru",
  "True",
  "NaN",
  "undefined",
  "'a'",
  '"\\x"',
  '"\\u12g4"',
  '"\t"',
  '"open',
  "[] []",
  "{a:1}",
  "/* c */ 1",
  "[1] // c",
  "}",
];

test.each(VALID)("agrees with JSON.parse on valid text %#", (text) => {
  const { root } = parseJson(text);
  expect(JSON.parse(formatJson(root))).toEqual(JSON.parse(text));
  expect(JSON.parse(formatJson(root, ""))).toEqual(JSON.parse(text));
});

test.each(INVALID)("refuses what JSON.parse refuses %#", (text) => {
  expect(() => {
    JSON.parse(text);
  }).toThrow();
  expect(failure(text)[0]).not.toBe("accepted");
});

test("formats like JSON.stringify", () => {
  const value = { a: [1, { b: null }], c: {}, d: [], e: "x" };
  const { root } = parseJson(JSON.stringify(value));
  expect(formatJson(root)).toBe(JSON.stringify(value, null, 2));
  expect(formatJson(root, "")).toBe(JSON.stringify(value));
});

test("keeps the original text of every number", () => {
  const text =
    '{"id":9007199254740993,"price":1.10,"big":123456789012345678901234567890,"e":1E400}';
  expect(formatJson(parseJson(text).root, "")).toBe(text);
  // What JSON.parse would have done.
  expect(JSON.stringify(JSON.parse(text))).toContain("9007199254740992");
});

test("tells which numbers a double cannot hold", () => {
  expect(["9007199254740993", "1e400", "0.12345678901234567890"].map(losesPrecision)).toEqual([
    true,
    true,
    true,
  ]);
  const exact = ["9007199254740992", "1.10", "-0", "100", "1e3", "0.001", "1e-7", "1E+21", "0.0"];
  expect(exact.filter(losesPrecision)).toEqual([]);
});

// Positions counted by hand.
test.each([
  ['{\n  "a": 1,\n  "b": 2,\n}', "trailingComma", 3, 9],
  ['{\n  "a": 1\n  "b": 2\n}', "expectedComma", 3, 3],
  ['{"a" 1}', "expectedColon", 1, 6],
  ["{a: 1}", "expectedKey", 1, 2],
  ["{'a': 1}", "wrongQuote", 1, 2],
  ['{\u00a0"a": 1}', "invisible", 1, 2],
  ['{"a":\u200b1}', "invisible", 1, 6],
  ["[1, // note\n2]", "comment", 1, 5],
  ["[True]", "badLiteral", 1, 2],
  ["[\n012]", "badNumber", 2, 1],
  ['["a\\qb"]', "badEscape", 1, 4],
  ['["a\tb"]', "controlCharacter", 1, 4],
  ['["a\nb"]', "openString", 1, 4],
  ['{"a": [1, 2', "unexpectedEnd", 1, 12],
  ['{"a": 1} x', "extraContent", 1, 10],
  ["[;]", "unexpectedCharacter", 1, 2],
  ["\n<html></html>", "html", 2, 1],
])("locates the error in %j", (text, code, line, column) => {
  expect(failure(text)).toEqual([code, line, column]);
});

test("reports an empty input, and the size, value and depth limits", () => {
  expect(failure(" \n ")).toEqual(["empty", undefined, undefined]);
  expect(failure(" ".repeat(limits.size) + "1")[0]).toBe("tooLarge");
  expect(failure("[" + "0,".repeat(limits.nodes) + "0]")[0]).toBe("tooManyValues");
  expect(failure("[".repeat(256) + "]".repeat(256))).toEqual(["accepted"]);
  expect(failure("[".repeat(257) + "]".repeat(257))).toEqual(["tooDeep", 1, 257]);
  expect(failure("[".repeat(100_000))[0]).toBe("tooDeep");
});

test("reports repeated keys with their place and keeps both", () => {
  const text = '{"a":1,\n"b":{"a":2},"a":3}';
  const parsed = parseJson(text);
  expect(parsed.duplicateCount).toBe(1);
  expect(parsed.duplicates.map(({ key, offset }) => [key, positionAt(text, offset)])).toEqual([
    ["a", { line: 2, column: 13 }],
  ]);
  expect(formatJson(parsed.root, "")).toBe('{"a":1,"b":{"a":2},"a":3}');
  const many = parseJson("{" + Array(30).fill('"k":0').join() + "}");
  expect([many.duplicates.length, many.duplicateCount, many.nodeCount]).toEqual([20, 29, 31]);
});

test("shows the text around an error on its line only", () => {
  expect(excerpt("ab\ncXd\nef", 4)).toEqual({ before: "c", at: "X", after: "d" });
  expect(excerpt("ab\ncd", 2)).toEqual({ before: "ab", at: "", after: "" });
  expect(excerpt("x", 0)).toEqual({ before: "", at: "x", after: "" });
  expect(excerpt("[1", 2)).toEqual({ before: "[1", at: "", after: "" });
});

test("normalizes the byte order mark and line breaks", () => {
  expect(normalizeInput("\ufeff{\r\n}\r")).toBe("{\n}\n");
  expect(normalizeInput("{}")).toBe("{}");
});

test("decodes UTF-8 and marked UTF-16, and refuses other bytes", () => {
  expect(decodeText(new TextEncoder().encode('"é"'))).toBe('"é"');
  expect(decodeText(new Uint8Array([0xff, 0xfe, 0x31, 0]))).toBe("1");
  expect(decodeText(new Uint8Array([0xfe, 0xff, 0, 0x31]))).toBe("1");
  // Without a mark, the zero byte of the first character is enough.
  expect(decodeText(new Uint8Array([0x7b, 0, 0x7d, 0]))).toBe("{}");
  expect(decodeText(new Uint8Array([0, 0x7b, 0, 0x7d]))).toBe("{}");
  expect(decodeText(new Uint8Array())).toBe("");
  expect(() => decodeText(new Uint8Array([0x22, 0xe9, 0x22]))).toThrow("encoding");
});

test("previews one short line", () => {
  expect(preview({ kind: "string", value: 'a"\n' })).toBe('"a\\"\\n"');
  expect(preview({ kind: "string", value: "abcdef" }, 3)).toBe('"ab...');
  expect(preview({ kind: "number", raw: "1.10" })).toBe("1.10");
  expect(preview({ kind: "array", items: [] })).toBe("");
});

test("parses in slices with the same result, and stops when aborted", async () => {
  const text = "[" + "1,".repeat(400_000) + "2]";
  const controller = new AbortController();
  expect(await parseJsonInSlices(text, controller.signal)).toEqual(parseJson(text));
  const pending = parseJsonInSlices(text, controller.signal);
  controller.abort();
  expect(await pending).toBeNull();
  await expect(parseJsonInSlices("[", new AbortController().signal)).rejects.toThrow(JsonError);
});
