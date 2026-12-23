import { JsonError } from "./errors";
import { limits, type JsonArray, type JsonNode, type JsonObject } from "./model";
import { readScalar, readString, skipSpace, unexpected } from "./scan";

/** Duplicate reports stop here; the count goes on. */
const MAX_DUPLICATES_LISTED = 20;

export interface ParsedJson {
  root: JsonNode;
  /** The first repeated keys, where they repeat. The count covers all of them. */
  duplicates: { key: string; offset: number }[];
  duplicateCount: number;
  nodeCount: number;
}

interface ObjectFrame {
  node: JsonObject;
  key: string;
  keys: Set<string>;
}
type Frame = ObjectFrame | { node: JsonArray };

/** Removes a byte order mark and turns every line break into one character, as a text area does. */
export function normalizeInput(text: string) {
  const start = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  return text.slice(start).replace(/\r\n?/g, "\n");
}

/** Strict JSON parser with its own stack, so that work can pause and depth cannot overflow. */
class Parser {
  private offset = 0;
  private state: "value" | "open" | "after" = "value";
  private readonly stack: Frame[] = [];
  private root: JsonNode = { kind: "null" };
  private nodeCount = 0;
  private readonly duplicates: ParsedJson["duplicates"] = [];
  private duplicateCount = 0;

  constructor(private readonly text: string) {}

  /** Runs a bounded number of steps. Returns the result once the text is read. */
  run(steps: number): ParsedJson | null {
    for (let step = 0; step < steps; step++) {
      this.offset = skipSpace(this.text, this.offset);
      const frame = this.stack.at(-1);
      if (this.state === "value") this.readValue();
      else if (!frame) return this.finish();
      else if (!this.closes(frame)) this.nextMember(frame);
    }
    return null;
  }

  private finish(): ParsedJson {
    const { root, duplicates, duplicateCount, nodeCount } = this;
    if (this.offset < this.text.length) throw new JsonError("extraContent", this.offset);
    return { root, duplicates, duplicateCount, nodeCount };
  }

  private readValue() {
    const character = this.text.charAt(this.offset);
    if (character === "{") {
      this.push({ node: { kind: "object", members: [] }, key: "", keys: new Set() });
    } else if (character === "[") {
      this.push({ node: { kind: "array", items: [] } });
    } else {
      const { node, end } = readScalar(this.text, this.offset);
      this.attach(node);
      this.offset = end;
      this.state = "after";
    }
  }

  private push(frame: Frame) {
    if (this.stack.length >= limits.depth) throw new JsonError("tooDeep", this.offset);
    this.attach(frame.node);
    this.stack.push(frame);
    this.offset++;
    this.state = "open";
  }

  private attach(node: JsonNode) {
    this.nodeCount++;
    if (this.nodeCount > limits.nodes) throw new JsonError("tooManyValues", this.offset);
    const frame = this.stack.at(-1);
    if (!frame) this.root = node;
    else if ("keys" in frame) frame.node.members.push({ key: frame.key, value: node });
    else frame.node.items.push(node);
  }

  private closes(frame: Frame) {
    if (this.text.charAt(this.offset) !== ("keys" in frame ? "}" : "]")) return false;
    this.stack.pop();
    this.offset++;
    this.state = "after";
    return true;
  }

  private nextMember(frame: Frame) {
    if (this.state === "after") this.readComma();
    if ("keys" in frame) this.readKey(frame);
    this.state = "value";
  }

  private readComma() {
    if (this.text.charAt(this.offset) !== ",") this.fail("expectedComma");
    const comma = this.offset;
    this.offset = skipSpace(this.text, comma + 1);
    if (/[\]}]/.test(this.text.charAt(this.offset))) throw new JsonError("trailingComma", comma);
  }

  private readKey(frame: ObjectFrame) {
    const start = this.offset;
    if (this.text.charAt(start) !== '"') this.fail("expectedKey");
    const { value, end } = readString(this.text, start);
    if (frame.keys.has(value)) {
      this.duplicateCount++;
      if (this.duplicates.length < MAX_DUPLICATES_LISTED) {
        this.duplicates.push({ key: value, offset: start });
      }
    }
    frame.keys.add(value);
    frame.key = value;
    this.offset = skipSpace(this.text, end);
    if (this.text.charAt(this.offset) !== ":") this.fail("expectedColon");
    this.offset++;
  }

  /** Throws the given code, unless the text shows a more precise mistake. */
  private fail(code: "expectedComma" | "expectedKey" | "expectedColon"): never {
    const error = unexpected(this.text, this.offset);
    throw error.code === "unexpectedCharacter" ? new JsonError(code, this.offset) : error;
  }
}

function start(text: string) {
  if (text.length > limits.size) throw new JsonError("tooLarge");
  const first = skipSpace(text, 0);
  if (first === text.length) throw new JsonError("empty");
  if (text.charAt(first) === "<") throw new JsonError("html", first);
  return new Parser(text);
}

export function parseJson(text: string): ParsedJson {
  const parser = start(text);
  for (;;) {
    const result = parser.run(limits.nodes);
    if (result) return result;
  }
}

/** Longest work before a pause, in milliseconds. The clock is read every STEPS steps. */
const SLICE = 12;
const STEPS = 500;

/** Same result as parseJson, but lets the page react between slices. Null once aborted. */
export async function parseJsonInSlices(text: string, signal: AbortSignal) {
  const parser = start(text);
  while (!signal.aborted) {
    const end = performance.now() + SLICE;
    do {
      const result = parser.run(STEPS);
      if (result) return result;
    } while (performance.now() < end);
    await new Promise((resolve) => setTimeout(resolve));
  }
  return null;
}
