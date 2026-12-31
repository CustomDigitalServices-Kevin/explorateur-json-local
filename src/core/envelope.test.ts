import { expect, test } from "vitest";
import { envelopeBody } from "./envelope";
import { parseJson } from "./parse";

test("recognizes the raw outputs of an action or a trigger", () => {
  const body = (text: string) => envelopeBody(parseJson(text).root)?.kind;
  expect(body('{"statusCode":200,"headers":{},"body":{"a":1}}')).toBe("object");
  expect(body('{"headers":{"Host":"x"},"body":[1]}')).toBe("array");
  for (const text of ['{"body":{"a":1}}', '{"statusCode":200}', "[1]", '{"headers":"h","body":1}'])
    expect(body(text)).toBeUndefined();
});
