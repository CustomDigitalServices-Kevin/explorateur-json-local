import { expect, test } from "vitest";
import { formatJson } from "./format";
import { parseJson } from "./parse";
import { escapeName, inferSchema } from "./schema";

function schema(text: string, tolerant = false): unknown {
  return JSON.parse(formatJson(inferSchema(parseJson(text).root, tolerant)));
}

/** Independent check: the subset of JSON Schema that the tool writes, read as the standard says. */
function accepts(rule: unknown, value: unknown): boolean {
  const { type, properties, required, items } = rule as {
    type?: string | string[];
    properties?: Record<string, unknown>;
    required?: string[];
    items?: unknown;
  };
  const actual = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
  const names = actual === "number" && Number.isInteger(value) ? ["integer", "number"] : [actual];
  if (type !== undefined && ![type].flat().some((name) => names.includes(name))) return false;
  if (Array.isArray(value)) {
    return items === undefined || value.every((item) => accepts(items, item));
  }
  if (typeof value !== "object" || value === null) return true;
  const entries = new Map(Object.entries(value));
  if (required?.some((key) => !entries.has(key))) return false;
  return Object.entries(properties ?? {}).every(
    ([key, next]) => !entries.has(key) || accepts(next, entries.get(key)),
  );
}

test("matches the schema of the Microsoft Learn example", () => {
  // logic-apps-perform-data-operations, "Parse JSON action". The tool adds "required".
  const text = '{"Member":{"Email":"a@fabrikam.com","FirstName":"Sophia","LastName":"Owen"}}';
  const string = { type: "string" };
  expect(schema(text)).toEqual({
    type: "object",
    properties: {
      Member: {
        type: "object",
        properties: { Email: string, FirstName: string, LastName: string },
        required: ["Email", "FirstName", "LastName"],
      },
    },
    required: ["Member"],
  });
});

test("adds null to a type seen with null, and accepts anything after null alone", () => {
  expect(schema('[{"a":"x","b":null},{"a":null,"b":null}]')).toEqual({
    type: "array",
    items: {
      type: "object",
      properties: { a: { type: ["string", "null"] }, b: {} },
      required: ["a", "b"],
    },
  });
});

test("FICHE: adresse absente, la propriété n'est pas obligatoire dans le schéma", () => {
  const text = '[{"nom":"A","adresse":{"ville":"Lyon"}},{"nom":"B"}]';
  const result = schema(text);
  expect(result).toMatchObject({ items: { required: ["nom"] } });
  expect(accepts(result, JSON.parse(text))).toBe(true);
  expect(accepts(result, [{ adresse: { ville: "Lyon" } }])).toBe(false);
});

test("FICHE: liste vide, le schéma ne dit rien des éléments", () => {
  expect(schema('{"value":[]}')).toEqual({
    type: "object",
    properties: { value: { type: "array" } },
    required: ["value"],
  });
});

test("describes a mixed list, integers and decimals", () => {
  expect(schema('[1,"a",{"x":1},{"x":1.5,"y":[true]},[2]]')).toEqual({
    type: "array",
    items: {
      type: ["integer", "string", "object", "array"],
      properties: { x: { type: "number" }, y: { type: "array", items: { type: "boolean" } } },
      required: ["x"],
      items: { type: "integer" },
    },
  });
  expect(schema("9007199254740993")).toEqual({ type: "integer" });
});

test("counts a repeated key once and keeps any property name", () => {
  const text = '[{"a":1,"a":"x"},{"__proto__":{"b":1}}]';
  expect(formatJson(inferSchema(parseJson(text).root), "")).toBe(
    '{"type":"array","items":{"type":"object","properties":{"a":{"type":"string"},' +
      '"__proto__":{"type":"object","properties":{"b":{"type":"integer"}},"required":["b"]}}}}',
  );
});

test.each([
  '{"value":[{"id":1,"tags":[]},{"id":2.5,"tags":["a",null]},{"id":null}],"next":null}',
  "[[1,[2]],[],[[null]],{}]",
  '{"":{"a\'b":[{"c":true},"d"]}}',
  "null",
])("each schema accepts its own sample %#", (text) => {
  expect(accepts(schema(text), JSON.parse(text))).toBe(true);
  expect(accepts(schema(text, true), JSON.parse(text))).toBe(true);
});

test("a tolerant schema accepts decimals, nulls and absent properties, not another type", () => {
  const result = schema('{"value":[{"prix":10,"nom":"A","vide":null}],"total":1}', true);
  expect(result).toEqual({
    type: ["object", "null"],
    properties: {
      value: {
        type: ["array", "null"],
        items: {
          type: ["object", "null"],
          properties: {
            prix: { type: ["number", "null"] },
            nom: { type: ["string", "null"] },
            vide: {},
          },
        },
      },
      total: { type: ["number", "null"] },
    },
  });
  expect(accepts(result, { value: [{ prix: 10.5 }, { nom: null }, null] })).toBe(true);
  expect(accepts(result, { value: [{ prix: "10" }] })).toBe(false);
});

// Each written name was evaluated by the Logic Apps engine and gave the original name back.
test.each([
  ["@odata.etag", "@@odata.etag"],
  ["@@odata", "@@@odata"],
  ["@{x}", "@@{x}"],
  ["@a@{1}", "@@a@{1}"],
  ["a@{1}b@{2}", "a@@{1}b@@{2}"],
  ["a@@{1}", "a@@@{1}"],
  ["@", "@"],
  ["x@y", "x@y"],
])("writes the property name %s for a flow definition", (name, written) => {
  expect(escapeName(name)).toBe(written);
  const result = schema(JSON.stringify([{ [name]: 1 }]));
  expect(result).toMatchObject({
    items: { properties: { [written]: { type: "integer" } }, required: [written] },
  });
});
