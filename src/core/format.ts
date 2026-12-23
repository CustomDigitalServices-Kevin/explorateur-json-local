import { childAt, childCount, type JsonNode } from "./model";

function writeChildren(node: JsonNode, indent: string, margin: string, out: string[]) {
  const [open, close] = node.kind === "object" ? ["{", "}"] : ["[", "]"];
  const count = childCount(node);
  const inner = margin + indent;
  out.push(open);
  for (let index = 0; index < count; index++) {
    const child = childAt(node, index);
    if (!child) break;
    if (index > 0) out.push(",");
    if (indent) out.push("\n", inner);
    if (node.kind === "object") {
      out.push(JSON.stringify(child.segment), indent ? ": " : ":");
    }
    write(child.node, indent, inner, out);
  }
  if (indent && count > 0) out.push("\n", margin);
  out.push(close);
}

function write(node: JsonNode, indent: string, margin: string, out: string[]) {
  if (node.kind === "string") out.push(JSON.stringify(node.value));
  else if (node.kind === "number") out.push(node.raw);
  else if (node.kind === "boolean") out.push(String(node.value));
  else if (node.kind === "null") out.push("null");
  else writeChildren(node, indent, margin, out);
}

/** Writes numbers with their original text and keeps repeated keys. Empty indent = one line. */
export function formatJson(node: JsonNode, indent = "  ") {
  const out: string[] = [];
  write(node, indent, "", out);
  return out.join("");
}

/** One line for the tree and the search results. Empty for an object or a list. */
export function preview(node: JsonNode, max = 120) {
  if (node.kind === "object" || node.kind === "array") return "";
  const text =
    node.kind === "string" ? JSON.stringify(node.value.slice(0, max + 1)) : formatJson(node);
  return text.length > max ? text.slice(0, max) + "..." : text;
}

function significant(text: string) {
  const [mantissa = "", exponent = "0"] = text.toLowerCase().replace("-", "").split("e");
  const [whole = "", fraction = ""] = mantissa.split(".");
  const digits = (whole + fraction).replace(/^0+/, "");
  const kept = digits.replace(/0+$/, "");
  const scale = Number(exponent) - fraction.length + digits.length - kept.length;
  return kept && kept + "e" + String(scale);
}

/** True when a tool that stores numbers as doubles, such as JavaScript, changes this value. */
export function losesPrecision(raw: string) {
  const value = Number(raw);
  return !Number.isFinite(value) || significant(String(value)) !== significant(raw);
}
