import type { JsonMember, JsonNode } from "./model";

type SchemaType = "object" | "array" | "string" | "integer" | "number" | "boolean" | "null";

/** What the sample shows at one place, all list items merged. */
interface Shape {
  types: Set<SchemaType>;
  objects: number;
  properties: Map<string, { shape: Shape; count: number }>;
  items: Shape | null;
}

function createShape(): Shape {
  return { types: new Set(), objects: 0, properties: new Map(), items: null };
}

function typeOf(node: JsonNode): SchemaType {
  if (node.kind !== "number") return node.kind;
  return /^-?\d+$/.test(node.raw) ? "integer" : "number";
}

function observe(shape: Shape, node: JsonNode) {
  shape.types.add(typeOf(node));
  if (node.kind === "array") {
    if (node.items.length > 0) shape.items ??= createShape();
    for (const item of node.items) if (shape.items) observe(shape.items, item);
  }
  if (node.kind !== "object") return;
  shape.objects++;
  // The last repeated key wins, so each key counts once per object.
  const members = new Map(node.members.map(({ key, value }) => [key, value]));
  for (const [key, value] of members) {
    const property = shape.properties.get(key) ?? { shape: createShape(), count: 0 };
    property.count++;
    shape.properties.set(key, property);
    observe(property.shape, value);
  }
}

const text = (value: string): JsonNode => ({ kind: "string", value });
const object = (members: JsonMember[]): JsonNode => ({ kind: "object", members });

function describeTypes(shape: Shape): JsonNode {
  const types = [...shape.types].filter(
    (type) => type !== "null" && !(type === "integer" && shape.types.has("number")),
  );
  if (shape.types.has("null")) types.push("null");
  const [only = "null"] = types;
  return types.length > 1 ? { kind: "array", items: types.map(text) } : text(only);
}

/** Accepts what a later answer often changes: a decimal, a null, an absent property. */
function loosen(shape: Shape) {
  if (shape.types.delete("integer")) shape.types.add("number");
  shape.types.add("null");
  for (const { shape: property } of shape.properties.values()) loosen(property);
  // No property is seen in every object any more, so none is required.
  shape.objects++;
  if (shape.items) loosen(shape.items);
}

/**
 * A flow evaluates the names and texts of its definition: "@odata.etag" would be read as an
 * expression. A first "@" is doubled, as the Microsoft designer does, else each "@{".
 */
export function escapeName(name: string) {
  return name.length > 1 && name.startsWith("@") ? "@" + name : name.replaceAll("@{", "@@{");
}

function describe(shape: Shape): JsonNode {
  // Only null in the sample: the real type is unknown, so accept anything.
  if (shape.types.size === 1 && shape.types.has("null")) return object([]);
  const members: JsonMember[] = [{ key: "type", value: describeTypes(shape) }];
  if (shape.types.has("object")) {
    const entries = [...shape.properties];
    const properties = entries.map(([key, entry]) => ({
      key: escapeName(key),
      value: describe(entry.shape),
    }));
    members.push({ key: "properties", value: object(properties) });
    const required = entries.filter(([, { count }]) => count === shape.objects);
    if (required.length > 0) {
      const items = required.map(([key]) => text(escapeName(key)));
      members.push({ key: "required", value: { kind: "array", items } });
    }
  }
  if (shape.items) members.push({ key: "items", value: describe(shape.items) });
  return object(members);
}

/** Schema for the "Parse JSON" action. A tree, so that any property name is safe. */
export function inferSchema(node: JsonNode, tolerant = false): JsonNode {
  const shape = createShape();
  observe(shape, node);
  if (tolerant) loosen(shape);
  return describe(shape);
}
