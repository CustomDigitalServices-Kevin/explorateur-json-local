import { expect, test } from "vitest";
import { checkExpression } from "./evaluate";
import {
  checkName,
  loopDepth,
  loopNames,
  pathExpression,
  planLoops,
  toReference,
  type Source,
} from "./expression";
import { childAt, childCount, findAddress, locate, type JsonNode, type Path } from "./model";
import { parseJson } from "./parse";

const http: Source = { root: "body", action: "Appel HTTP" };

function plan(text: string, path: Path, names = ["Boucle A", "Boucle B"]) {
  const { root } = parseJson(text);
  const node = locate(root, findAddress(root, path) ?? [-1])?.node;
  if (!node) throw new Error("Wrong path");
  return { ...planLoops(http, path, node, names), depth: loopDepth(path, node) };
}

test("writes each documented source", () => {
  const path = ["value", 0, "id"];
  expect(pathExpression(http, path)).toBe("body('Appel_HTTP')?['value']?[0]?['id']");
  expect(pathExpression({ ...http, root: "outputs" }, path)).toBe(
    "outputs('Appel_HTTP')?['body']?['value']?[0]?['id']",
  );
  expect(pathExpression({ ...http, root: "composed" }, path)).toBe(
    "outputs('Appel_HTTP')?['value']?[0]?['id']",
  );
  expect(pathExpression({ ...http, root: "trigger" }, path)).toBe(
    "triggerBody()?['value']?[0]?['id']",
  );
  expect(pathExpression(http, [])).toBe("body('Appel_HTTP')");
});

test("only replaces spaces in an action name, and reports what the designer refuses", () => {
  expect(toReference("Obtenir l'élément (v2) - test.1")).toBe("Obtenir_l'élément_(v2)_-_test.1");
  expect(pathExpression({ root: "body", action: "L'appel" }, [])).toBe("body('L''appel')");
  expect(checkName("Appel HTTP")).toEqual({ empty: false, tooLong: false, refused: [] });
  expect(checkName("a/b: c?").refused).toEqual([":", "?", "/"]);
  expect(checkName(" ").empty).toBe(true);
  expect([checkName("x".repeat(80)).tooLong, checkName("x".repeat(81)).tooLong]).toEqual([
    false,
    true,
  ]);
});

test("FICHE: nom de propriété contenant une apostrophe", () => {
  const { root } = parseJson(`{"Date d'envoi":{"l'''heure":"10:00"}}`);
  const expression = pathExpression(http, ["Date d'envoi", "l'''heure"]);
  expect(expression).toBe("body('Appel_HTTP')?['Date d''envoi']?['l''''''heure']");
  expect(checkExpression(expression, root, "body")).toEqual({ status: "found", address: [0, 0] });
});

test("FICHE: adresse absente, l'expression renvoie null au lieu d'arrêter le flux", () => {
  const { root } = parseJson('{"clients":[{"adresse":{"ville":"Lyon"}},{"nom":"B"}]}');
  const check = (text: string) => checkExpression(text, root, "body");
  expect(check("body('A')?['clients']?[0]?['adresse']?['ville']")).toEqual({
    status: "found",
    address: [0, 0, 0, 0],
  });
  expect(check("body('A')?['clients']?[1]?['adresse']?['ville']")).toEqual({
    status: "missing",
    at: "?['adresse']",
    index: false,
  });
  expect(check("body('A')['clients'][1]['adresse']['ville']")).toEqual({
    status: "fails",
    at: "['adresse']",
  });
  // The missing step is safe, but the next one reads a property of null.
  expect(check("body('A')?['clients']?[1]?['adresse']['ville']")).toEqual({
    status: "fails",
    at: "['ville']",
  });
  expect(check("body('A')?['clients']?[2]")).toMatchObject({ at: "?[2]", index: true });
});

test("FICHE: liste vide, une boucle sans propriété et une première valeur gardée", () => {
  const result = plan('{"value":[]}', ["value"]);
  expect(result.loops).toEqual([{ name: "Boucle_A", input: "body('Appel_HTTP')?['value']" }]);
  expect(result.fields).toEqual([]);
  expect(result.first).toBe(
    "if(empty(body('Appel_HTTP')?['value']), null, first(body('Appel_HTTP')?['value']))",
  );
});

test("plans one loop, its Select and its first item", () => {
  const result = plan('{"value":[{"a":{"b":1}},{"a":{"b":2}}]}', ["value", 1, "a", "b"]);
  expect(result.value).toBe("items('Boucle_A')?['a']?['b']");
  expect(result.select).toEqual({
    from: "body('Appel_HTTP')?['value']",
    map: "item()?['a']?['b']",
  });
  expect(result.first).toBe(
    "if(empty(body('Appel_HTTP')?['value']), null, first(body('Appel_HTTP')?['value'])?['a']?['b'])",
  );
});

test("plans nested loops, each fed by the one around it", () => {
  const result = plan('{"orders":[{"lines":[{"sku":"x"},{"l\'art":1}]}]}', ["orders", 0, "lines"]);
  expect(result.depth).toBe(2);
  expect(result.loops).toEqual([
    { name: "Boucle_A", input: "body('Appel_HTTP')?['orders']" },
    { name: "Boucle_B", input: "items('Boucle_A')?['lines']" },
  ]);
  expect(result.fields).toEqual([
    { key: "sku", expression: "items('Boucle_B')?['sku']" },
    { key: "l'art", expression: "items('Boucle_B')?['l''art']" },
  ]);
  expect([result.select, result.first]).toEqual([null, null]);
});

test("plans loops over lists of lists, and none without a list", () => {
  const result = plan("[[1,2]]", [0, 1]);
  expect(result.loops?.map(({ input }) => input)).toEqual([
    "body('Appel_HTTP')",
    "items('Boucle_A')",
  ]);
  expect(result.value).toBe("items('Boucle_B')");
  expect(plan('{"a":1}', ["a"])).toEqual({ depth: 0 });
});

test("limits the listed properties", () => {
  const item = Array.from({ length: 60 }, (_, index) => `"k${String(index)}":0`).join();
  expect(plan(`[{${item}}]`, []).fields).toHaveLength(50);
});

test("names each loop differently by default", () => {
  expect(loopNames([], "Boucle", 3)).toEqual(["Boucle", "Boucle 2", "Boucle 3"]);
  expect(loopNames(["Clients", " "], "Boucle", 2)).toEqual(["Clients", "Boucle 2"]);
});

test("every generated path reads back the value it was made from", () => {
  const { root } = parseJson(`{"a'b":[{"":[true]},[null,{"x]y":"?['z']"}]],"@odata.type":1}`);
  let count = 0;
  const walk = (node: JsonNode, address: number[]) => {
    const path = locate(root, address)?.path ?? [];
    for (const kind of ["body", "outputs", "composed", "trigger"] as const) {
      const expression = pathExpression({ root: kind, action: "L'appel" }, path);
      expect(checkExpression(expression, root, kind)).toEqual({ status: "found", address });
    }
    count++;
    for (let index = 0; index < childCount(node); index++) {
      const child = childAt(node, index);
      if (child) walk(child.node, [...address, index]);
    }
  };
  walk(root, []);
  expect(count).toBe(10);
});

test("checks expressions pasted from a flow", () => {
  const { root } = parseJson('{"a":1}');
  const status = (text: string) => checkExpression(text, root, "body").status;
  expect(status("@{body('X')?['a']}")).toBe("found");
  expect(status("@triggerOutputs()?['body']?['a']")).toBe("found");
  expect(status("outputs('X')?['other/a']")).toBe("notBody");
  expect(status("outputs('X')")).toBe("syntax");
  expect(status("items('Boucle')?['a']")).toBe("loop");
  expect(status("item()?['a']")).toBe("loop");
  expect(status("body('X')?['a'")).toBe("syntax");
  expect(status("concat('a')")).toBe("syntax");
});

test("reads the body/property form of the designer", () => {
  const { root } = parseJson('{"a":{"b":[7]},"c/d":1}');
  const check = (text: string) => checkExpression(text, root, "outputs");
  expect(check("outputs('X')?['body/a']")).toEqual({ status: "found", address: [0] });
  expect(check("outputs('X')?['body/a/b']?[0]")).toEqual({ status: "found", address: [0, 0, 0] });
  expect(check("triggerOutputs()?['body/a']").status).toBe("found");
  // A property name with a slash is not found that way: the engine splits the whole step.
  expect(check("outputs('X')?['body/c/d']").status).toBe("missing");
  expect(check("outputs('X')?['body']?['c/d']")).toEqual({ status: "found", address: [1] });
  expect(check("outputs('X')?['body/z']")).toMatchObject({ status: "missing", at: "?['body/z']" });
  expect(check("outputs('X')['body/z']")).toEqual({ status: "fails", at: "['body/z']" });
});

test("ignores the case of every letter", () => {
  for (const name of ["zone", "abcdefghijklmnopqrstuvwxyz", "éàü", "œuvre"]) {
    const { root } = parseJson(JSON.stringify({ [name]: 1 }));
    const expression = `body('X')?['${name.toUpperCase()}']`;
    expect(checkExpression(expression, root, "body").status, name).toBe("found");
  }
});

test("names the step that stops the flow, with or without a question mark", () => {
  const { root } = parseJson('{"value":[{"name":"a"}],"text":"t","none":null,"o":{}}');
  const check = (path: string) => checkExpression("body('X')" + path, root, "body");
  for (const [path, at] of [
    ["?['value']?['name']", "?['name']"],
    ["?['value']['name']", "['name']"],
    ["?['text']?['name']", "?['name']"],
    ["?['o']?[0]", "?[0]"],
  ] as const) {
    expect(check(path)).toEqual({ status: "wrongStep", at });
  }
  expect(check("?['none']?['name']").status).toBe("missing");
  expect(check("?['value']?[4]")).toEqual({ status: "missing", at: "?[4]", index: true });
});

test("tells a hidden duplicate from the value the flow reads", () => {
  const { root } = parseJson('{"a":{"x":1},"a":{"x":2}}');
  expect(findAddress(root, ["a", "x"])).toEqual([1, 0]);
  expect([locate(root, [0, 0])?.hidden, locate(root, [1, 0])?.hidden]).toEqual([true, false]);
  expect(locate(root, [5])).toBeNull();
  expect(childAt({ kind: "null" }, 0)).toBeNull();
});
