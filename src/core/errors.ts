export type JsonErrorCode =
  | "empty"
  | "tooLarge"
  | "tooManyValues"
  | "tooDeep"
  | "encoding"
  | "unreadable"
  | "html"
  | "unexpectedEnd"
  | "unexpectedCharacter"
  | "extraContent"
  | "trailingComma"
  | "expectedComma"
  | "expectedColon"
  | "expectedKey"
  | "invisible"
  | "wrongQuote"
  | "comment"
  | "badLiteral"
  | "badNumber"
  | "badEscape"
  | "controlCharacter"
  | "openString";

export class JsonError extends Error {
  constructor(
    readonly code: JsonErrorCode,
    /** Null when the error is about the whole input. */
    readonly offset: number | null = null,
  ) {
    super(code);
  }
}

/** 1-based line and column. A column counts UTF-16 units, as most code editors do. */
export function positionAt(text: string, offset: number) {
  let line = 1;
  let start = 0;
  let next = text.indexOf("\n");
  while (next >= 0 && next < offset) {
    line++;
    start = next + 1;
    next = text.indexOf("\n", start);
  }
  return { line, column: offset - start + 1 };
}

const CONTEXT = 40;

/** The text around an error, on its own line, split where the error is. */
export function excerpt(text: string, offset: number) {
  const lineStart = offset === 0 ? 0 : text.lastIndexOf("\n", offset - 1) + 1;
  const lineEnd = text.indexOf("\n", offset);
  const end = Math.max(offset, lineEnd < 0 ? text.length : lineEnd);
  return {
    before: text.slice(Math.max(lineStart, offset - CONTEXT), offset),
    at: text.slice(offset, Math.min(end, offset + 1)),
    after: text.slice(offset + 1, Math.min(end, offset + CONTEXT)),
  };
}
