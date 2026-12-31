import { formatJson } from "./format";
import type { JsonNode, Path } from "./model";

/** Null = the property is absent from this item. A null value is a cell. */
export type Cell = JsonNode | null;
/** Wider tables stop here; the count of the others is reported. */
export const MAX_COLUMNS = 200;

export interface Table {
  /** Null = the item itself, for items that are not objects. */
  columns: (string | null)[];
  omittedColumns: number;
  /** Cells are missing where the property is absent. Read a row with rowCells. */
  rows: (JsonNode | undefined)[][];
}

/** The closest list around the selection, else the closest object. */
export function tablePath(root: JsonNode, path: Path, node: JsonNode): Path {
  if (node.kind === "array") return path;
  const lastIndex = path.map((segment) => typeof segment).lastIndexOf("number");
  if (lastIndex >= 0) return path.slice(0, lastIndex);
  return node.kind === "object" || root === node ? path : path.slice(0, -1);
}

export function buildTable(node: JsonNode): Table {
  const items = node.kind === "array" ? node.items : [node];
  const positions = new Map<string | null, number>();
  const rows = items.map((item) => {
    const row: (JsonNode | undefined)[] = [];
    const members = item.kind === "object" ? item.members : [{ key: null, value: item }];
    for (const { key, value } of members) {
      const position = positions.get(key) ?? positions.size;
      positions.set(key, position);
      if (position < MAX_COLUMNS) row[position] = value;
    }
    return row;
  });
  const columns = [...positions.keys()].slice(0, MAX_COLUMNS);
  return { columns, omittedColumns: positions.size - columns.length, rows };
}

export function rowCells(table: Table, index: number): Cell[] {
  const row = table.rows[index] ?? [];
  return table.columns.map((_, position) => row[position] ?? null);
}

export function cellText(cell: Cell) {
  if (!cell || cell.kind === "null") return "";
  return cell.kind === "string" ? cell.value : formatJson(cell, "");
}

/** A spreadsheet could run a text cell that starts like a formula. */
function protect(value: string) {
  return /^[=+\-@\t\r\uff1d\uff0b\uff0d\uff20]/.test(value) ? "'" + value : value;
}

function field(value: string, separator: string) {
  return /["\r\n]/.test(value) || value.includes(separator)
    ? '"' + value.replaceAll('"', '""') + '"'
    : value;
}

/** Header of the items that are not objects, different from every property name. */
export function itemColumn(table: Table, base: string) {
  let name = base;
  for (let count = 2; table.columns.includes(name); count++) name = `${base} (${String(count)})`;
  return name;
}

export interface TableFormat {
  separator: string;
  /** A French spreadsheet reads "1.5" as a text and "1,5" as a number. */
  decimal: string;
  itemHeader: string;
}

/** Separated text for a spreadsheet. Numbers keep all their digits. */
export function writeTable(table: Table, { separator, decimal, itemHeader }: TableFormat) {
  const item = itemColumn(table, itemHeader);
  const header = table.columns.map((name) => field(protect(name ?? item), separator));
  const lines = table.rows.map((_, index) =>
    rowCells(table, index).map((cell) => {
      const value = cellText(cell);
      return field(
        cell?.kind === "number" ? value.replace(".", decimal) : protect(value),
        separator,
      );
    }),
  );
  // Quotes keep a row whose only cell is empty: a blank line would be skipped.
  const text = [header, ...lines].map((cells) => cells.join(separator) || '""');
  return text.join("\r\n") + "\r\n";
}
