import { expect, test } from "@playwright/test";
import { accessible, openApp } from "./helpers";

test("warns when a loop would stop on another item of the sample", async ({ page }) => {
  await openApp(page);
  const input = page.getByTestId("input");
  const warnings = page.getByTestId("loop-warnings").getByRole("paragraph");
  await input.fill('{"value":[{"id":1},"texte",{"id":3}]}');
  await page.getByRole("treeitem", { name: /^value/ }).click();
  await expect(warnings).toContainText("n'ont pas la même forme");
  await accessible(page);
  await input.fill('{"value":[{"lignes":[{"p":1}]},{}]}');
  await page.getByTestId("check").fill("body('HTTP')?['value']?[0]?['lignes']");
  await page.getByTestId("check-show").click();
  await expect(warnings).toContainText("coalesce(expression, json('[]'))");
  await input.fill('{"value":[{"lignes":[{"p":1}]},{"lignes":[]}]}');
  await expect(warnings).toHaveCount(0);
  await page.getByTestId("check").fill("outputs('HTTP')?['statusCode']");
  await expect(page.getByTestId("check-result")).toContainText("que le corps de la réponse");
});

test("gives json() inside a loop and the table of the chosen duplicate", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("input").fill('{"it":[{"obj":"{\\"id\\":1}"}]}');
  await page.getByTestId("check").fill("body('HTTP')?['it']?[0]?['obj']");
  await page.getByTestId("check-show").click();
  await expect(page.getByTestId("loop-json")).toHaveText(
    "if(empty(items('Appliquer_à_chacun')?['obj']), null, json(items('Appliquer_à_chacun')?['obj']))",
  );
  await page.getByTestId("input").fill('{"a":[{"x":1}],"a":[{"y":2}]}');
  await page.getByRole("treeitem", { name: /^a/ }).first().click();
  await page.getByTestId("view-table").click();
  await expect(page.getByTestId("table")).toContainText("x");
  await expect(page.getByTestId("table")).not.toContainText("y");
});

test("keeps the document when the chosen file is empty", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("input").fill('{"garde":"moi"}');
  await expect(page.getByRole("treeitem", { name: /^garde/ })).toBeVisible();
  const file = { name: "vide.json", mimeType: "application/json", buffer: Buffer.from(" \n") };
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByText("Le document est vide.")).toBeVisible();
  await expect(page.getByTestId("input")).toHaveValue('{"garde":"moi"}');
  await page.getByTestId("input").fill('{\u00a0"a":1}');
  await expect(page.getByText("Caractère invisible")).toBeVisible();
});

test("keeps what was typed and the chosen value while the JSON is corrected", async ({ page }) => {
  await openApp(page);
  const input = page.getByTestId("input");
  const path = "body('HTTP')?['v']?[0]?['m']?[0]?['x']";
  await input.fill('{"a":1,"v":[{"m":[{"x":1}]}]}');
  await page.getByTestId("check").fill(path);
  await page.getByTestId("check-show").click();
  await page.getByTestId("search").fill("x");
  await page.getByTestId("loop-name-0").fill("Boucle A");
  await page.getByTestId("loop-name-1").fill("boucle a");
  await expect(page.getByTestId("loops")).toContainText("Deux boucles portent le même nom");
  await page.getByTestId("loop-name-1").fill("B?");
  await expect(page.getByTestId("loops")).not.toContainText("même nom");
  await expect(page.getByTestId("loops").locator(".warning")).toContainText("?");
  await page.getByTestId("view-table").click();
  await page.getByTestId("view-expression").click();
  await expect(page.getByTestId("loop-name-0")).toHaveValue("Boucle A");
  await input.fill('{"a":1,');
  await expect(page.getByTestId("check")).toHaveCount(0);
  await input.fill('{"z":0,"a":1,"v":[{"m":[{"x":1}]}]}');
  await expect(page.getByTestId("check")).toHaveValue(path);
  await expect(page.getByTestId("search")).toHaveValue("x");
  await expect(page.getByTestId("expression")).toHaveText(path);
});

test("follows the chosen value in the tree, and clears everything at once", async ({ page }) => {
  await openApp(page);
  const input = page.getByTestId("input");
  await input.fill('{"a":{"x":1},"b":{"y":2}}');
  await page.getByTestId("check").fill("body('HTTP')?['b']?['y']");
  await page.getByTestId("check-show").click();
  await input.fill('{"z":{"q":1},"a":{"x":1},"b":{"y":2}}');
  await expect(page.getByTestId("expression")).toHaveText("body('HTTP')?['b']?['y']");
  await expect(page.getByRole("treeitem", { name: /^y/ })).toHaveAttribute("aria-selected", "true");
  await page.getByTestId("view-schema").click();
  await page.getByTestId("tolerant").check();
  await page.getByTestId("view-table").click();
  await page.getByTestId("view-schema").click();
  await expect(page.getByTestId("tolerant")).toBeChecked();
  await page.getByTestId("action").fill("Mon action");
  await page.getByRole("button", { name: "Vider" }).click();
  await input.fill('{"a":1}');
  await expect(page.getByTestId("check")).toHaveValue("");
  await expect(page.getByTestId("action")).toHaveValue("HTTP");
  await expect(page.getByTestId("view-expression")).toHaveAttribute("aria-pressed", "true");
});

test("keeps only the body of raw outputs and doubles the @ of a schema", async ({ page }) => {
  await openApp(page);
  const raw = '{"statusCode":200,"headers":{},"body":{"@odata.context":"c","value":[]}}';
  await page.getByTestId("input").fill(raw);
  await expect(page.getByTestId("envelope")).toContainText("statusCode");
  await accessible(page);
  await page.getByTestId("keep-body").click();
  await expect(page.getByTestId("envelope")).toHaveCount(0);
  await page.getByRole("treeitem", { name: /^value/ }).click();
  await expect(page.getByTestId("expression")).toHaveText("body('HTTP')?['value']");
  await page.getByRole("treeitem").first().click();
  await page.getByTestId("view-schema").click();
  await expect(page.getByTestId("schema")).toContainText('"@@odata.context"');
});
