import { expect, test } from "vitest";
import { parseJson } from "./parse";
import { MAX_RESULTS, search } from "./search";
import { MAX_COLUMNS, buildTable, cellText, rowCells, tablePath, writeTable } from "./table";
import { PAGE, initialTree, reveal, setOpen, setPage, visibleRows, type TreeState } from "./tree";

const node = (text: string) => parseJson(text).root;
const numbers = (count: number) =>
  node("[" + Array.from({ length: count }, (_, i) => i).join() + "]");

test("FICHE: adresse absente et valeur nulle restent distinctes dans le tableau", () => {
  const table = buildTable(node('[{"nom":"A","adresse":null},{"nom":"B"}]'));
  expect(table.columns).toEqual(["nom", "adresse"]);
  expect(rowCells(table, 0)[1]).toEqual({ kind: "null" });
  expect(rowCells(table, 1)[1]).toBeNull();
  expect(writeTable(table, { separator: ";", decimal: ".", itemHeader: "valeur" })).toBe(
    "nom;adresse\r\nA;\r\nB;\r\n",
  );
});

test("FICHE: liste vide, un tableau sans colonne ni ligne", () => {
  expect(buildTable(node("[]"))).toEqual({ columns: [], omittedColumns: 0, rows: [] });
});

test("writes mixed items, nested values, big numbers and quoted fields", () => {
  const table = buildTable(node('[{"id":9007199254740993,"o":{"x":[1]}},"a;b",{"id":-5}]'));
  expect(table.columns).toEqual(["id", "o", null]);
  expect(writeTable(table, { separator: ";", decimal: ".", itemHeader: "valeur" })).toBe(
    'id;o;valeur\r\n9007199254740993;"{""x"":[1]}";\r\n;;"a;b"\r\n-5;;\r\n',
  );
  expect(cellText({ kind: "boolean", value: false })).toBe("false");
});

test("neutralizes text that a spreadsheet would run as a formula", () => {
  const table = buildTable(node('[{"=h":"=1+1"},{"=h":"@x"},{"=h":"a=b"}]'));
  expect(writeTable(table, { separator: ",", decimal: ".", itemHeader: "value" })).toBe(
    "'=h\r\n'=1+1\r\n'@x\r\na=b\r\n",
  );
});

test("limits the columns and counts the others", () => {
  const wide = Array.from({ length: MAX_COLUMNS + 5 }, (_, i) => `"k${String(i)}":0`).join();
  const table = buildTable(node(`{${wide}}`));
  expect([table.columns.length, table.omittedColumns, rowCells(table, 9).length]).toEqual([
    MAX_COLUMNS,
    5,
    MAX_COLUMNS,
  ]);
});

test("picks the closest list, else the closest object", () => {
  const root = node('{"a":{"b":[{"c":1}],"d":2}}');
  expect(tablePath(root, ["a", "b", 0, "c"], node("1"))).toEqual(["a", "b"]);
  expect(tablePath(root, ["a", "b"], node("[]"))).toEqual(["a", "b"]);
  expect(tablePath(root, ["a", "d"], node("2"))).toEqual(["a"]);
  expect(tablePath(root, ["a"], node("{}"))).toEqual(["a"]);
  expect(tablePath(root, [], root)).toEqual([]);
});

function ids(text: string, state: TreeState) {
  return visibleRows(node(text), state).map((row) => row.id + "/" + String(row.level));
}

test("lists only the open rows, with their level and position", () => {
  const text = '{"a":[1,2],"b":{}}';
  expect(ids(text, initialTree)).toEqual(["root/1", "0/2", "1/2"]);
  const open = setOpen(initialTree, "0", true);
  expect(ids(text, open)).toEqual(["root/1", "0/2", "0.0/3", "0.1/3", "1/2"]);
  expect(ids(text, setOpen(open, "root", false))).toEqual(["root/1"]);
  expect(visibleRows(node(text), open).at(-1)).toMatchObject({
    segment: "b",
    position: 2,
    size: 2,
    expanded: null,
  });
});

test("shows a long list one page at a time", () => {
  const first = visibleRows(numbers(250), initialTree);
  expect(first).toHaveLength(1 + PAGE + 1);
  expect(first.at(-1)).toMatchObject({ type: "page", page: 1, from: 101, to: 200, total: 250 });
  const last = visibleRows(numbers(250), setPage(initialTree, "root", 2));
  expect(last).toHaveLength(1 + 1 + 50);
  expect(last[1]).toMatchObject({ type: "page", page: 1, position: 1, size: 51 });
  expect(last.at(-1)).toMatchObject({ segment: 249, position: 51 });
  // The list got shorter after an edit.
  expect(visibleRows(numbers(3), setPage(initialTree, "root", 2))).toHaveLength(4);
});

test("reveals a value deep in a long list", () => {
  const root = node(`{"v":[${Array(150).fill('{"x":1}').join()}]}`);
  const rows = visibleRows(root, reveal(initialTree, [0, 149, 0]));
  expect(rows.some(({ id }) => id === "0.149.0")).toBe(true);
});

test("finds keys and values without case or accents", () => {
  const root = node('{"Société":{"ville":"ÉVRY","n":10},"x":[null,true,"societe"]}');
  expect(search(root, "SOCIETE", "all").results).toEqual([[0], [1, 2]]);
  expect(search(root, "societe", "keys").results).toEqual([[0]]);
  expect(search(root, "evry", "values").results).toEqual([[0, 0]]);
  expect(search(root, "10", "values").results).toEqual([[0, 1]]);
  expect(search(root, "null", "all").results).toEqual([[1, 0]]);
  expect(search(root, "true", "all").results).toEqual([[1, 1]]);
  expect(search(root, "  ", "all")).toEqual({ results: [], more: false });
});

test("stops at the result limit and says so", () => {
  expect(search(node("[" + "7,".repeat(MAX_RESULTS) + "0]"), "7", "all").more).toBe(false);
  const { results, more } = search(node("[" + "7,".repeat(150) + "0]"), "7", "all");
  expect([results.length, more]).toEqual([MAX_RESULTS, true]);
});

test("keeps a row whose only cell is empty, and names apart a value and a property", () => {
  const write = (text: string) =>
    writeTable(buildTable(parseJson(text).root), {
      separator: ";",
      decimal: ".",
      itemHeader: "valeur",
    });
  // A blank line would be skipped by the spreadsheet or the next reader.
  expect(write('[{"a":"x"},{"a":null},{"a":""},{"b":1}]')).toBe("a;b\r\nx;\r\n;\r\n;\r\n;1\r\n");
  expect(write('[{"a":"x"},{"a":null},{}]')).toBe('a\r\nx\r\n""\r\n""\r\n');
  expect(write('[1,{"valeur":2}]')).toBe("valeur (2);valeur\r\n1;\r\n;2\r\n");
});

test("writes decimals as the spreadsheet of the language reads them", () => {
  const table = buildTable(
    node('[{"n":1.5,"t":"1.5","o":{"x":2.5}},{"n":-3.25e2,"t":"","o":null}]'),
  );
  const format = { separator: ";", decimal: ",", itemHeader: "valeur" };
  expect(writeTable(table, format)).toBe('n;t;o\r\n1,5;1.5;"{""x"":2.5}"\r\n-3,25e2;;\r\n');
});
