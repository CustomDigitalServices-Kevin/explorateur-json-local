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
    "json(items('Appliquer_à_chacun')?['obj'])",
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
