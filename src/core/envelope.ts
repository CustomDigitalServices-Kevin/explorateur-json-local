import type { JsonNode } from "./model";

/** The body inside the raw outputs of an action or a trigger, null for any other document. */
export function envelopeBody(root: JsonNode) {
  if (root.kind !== "object") return null;
  const find = (name: string) => root.members.find(({ key }) => key === name)?.value;
  const raw = find("statusCode")?.kind === "number" || find("headers")?.kind === "object";
  return (raw && find("body")) || null;
}
