import { JsonError } from "./errors";
import type { JsonNode } from "./model";

const QUOTE = 0x22;
const BACKSLASH = 0x5c;
const ESCAPES = new Map([
  ['"', '"'],
  ["\\", "\\"],
  ["/", "/"],
  ["b", "\b"],
  ["f", "\f"],
  ["n", "\n"],
  ["r", "\r"],
  ["t", "\t"],
]);
const LITERALS = new Map<string, JsonNode>([
  ["true", { kind: "boolean", value: true }],
  ["false", { kind: "boolean", value: false }],
  ["null", { kind: "null" }],
]);

export function skipSpace(text: string, offset: number) {
  let index = offset;
  for (;;) {
    const code = text.charCodeAt(index);
    if (code !== 0x20 && code !== 0x0a && code !== 0x0d && code !== 0x09) return index;
    index++;
  }
}

function readEscape(text: string, offset: number) {
  const letter = text.charAt(offset + 1);
  if (letter === "u") {
    const hex = text.slice(offset + 2, offset + 6);
    if (!/^[\da-f]{4}$/i.test(hex)) throw new JsonError("badEscape", offset);
    return { value: String.fromCharCode(Number.parseInt(hex, 16)), end: offset + 6 };
  }
  const value = ESCAPES.get(letter);
  if (value === undefined) throw new JsonError("badEscape", offset);
  return { value, end: offset + 2 };
}

/** Reads the string whose opening quote is at the offset. */
export function readString(text: string, offset: number) {
  let value = "";
  let start = offset + 1;
  let index = start;
  while (index < text.length) {
    const code = text.charCodeAt(index);
    if (code === QUOTE) return { value: value + text.slice(start, index), end: index + 1 };
    if (code === BACKSLASH) {
      const escape = readEscape(text, index);
      value += text.slice(start, index) + escape.value;
      start = escape.end;
      index = start;
    } else if (code < 0x20) {
      throw new JsonError(code === 0x0a ? "openString" : "controlCharacter", index);
    } else index++;
  }
  throw new JsonError("unexpectedEnd", text.length);
}

function readNumber(text: string, offset: number): { node: JsonNode; end: number } {
  const pattern = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  pattern.lastIndex = offset;
  const raw = pattern.exec(text)?.[0] ?? "";
  const end = offset + raw.length;
  if (!raw || /[\w.+-]/.test(text.charAt(end))) throw new JsonError("badNumber", offset);
  return { node: { kind: "number", raw }, end };
}

/** Hard or zero-width spaces and marks, often copied from a chat or an email. */
const INVISIBLE = /[\u00a0\u00ad\u1680\u2000-\u200f\u2028-\u202f\u205f-\u2064\u3000\ufeff]/;

/** Names the usual mistakes instead of a bare "unexpected character". */
export function unexpected(text: string, offset: number) {
  const character = text.charAt(offset);
  if (!character) return new JsonError("unexpectedEnd", offset);
  if (INVISIBLE.test(character)) return new JsonError("invisible", offset);
  if (/['\u2018\u2019\u201c\u201d]/.test(character)) return new JsonError("wrongQuote", offset);
  if (/^\/[/*]/.test(text.slice(offset, offset + 2))) return new JsonError("comment", offset);
  return new JsonError("unexpectedCharacter", offset);
}

export function readScalar(text: string, offset: number): { node: JsonNode; end: number } {
  const character = text.charAt(offset);
  if (character === '"') {
    const { value, end } = readString(text, offset);
    return { node: { kind: "string", value }, end };
  }
  if (/[-+.\d]/.test(character)) return readNumber(text, offset);
  const pattern = /[A-Za-z_]\w*/y;
  pattern.lastIndex = offset;
  const word = pattern.exec(text)?.[0];
  if (word === undefined) throw unexpected(text, offset);
  const node = LITERALS.get(word);
  if (!node) throw new JsonError("badLiteral", offset);
  return { node, end: offset + word.length };
}
