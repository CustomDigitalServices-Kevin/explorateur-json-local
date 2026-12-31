import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { accessible, fits, openApp } from "./helpers";

const ACTION = { fr: "Appel l'API", en: "Call l'API" } as const;
const KEY = { fr: "Date d'envoi", en: "Customer's note" } as const;

async function copied(page: Page, testId: string) {
  await page.getByTestId(testId).click();
  await expect(page.getByTestId(testId).locator("xpath=..").getByRole("status")).not.toBeEmpty();
  return page.evaluate(() => navigator.clipboard.readText());
}

async function downloaded(page: Page, testId: string) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByTestId(testId).click(),
  ]);
  return readFile(await download.path(), "utf8");
}

test.beforeEach(async ({ context, browserName }) => {
  // Only Chromium knows these permissions; the others allow a copy after a click.
  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  }
});

for (const language of ["fr", "en"] as const) {
  test("finds a value and copies what the flow needs, " + language, async ({ page }) => {
    test.skip(test.info().project.name.startsWith("webkit"), "WebKit refuses clipboard reads");
    await openApp(page, language);
    await page.getByTestId("example").click();
    await expect(page.getByTestId("status")).toContainText(language === "fr" ? "valide" : "Valid");
    await page.getByTestId("action").fill(ACTION[language]);
    const root = `body('${ACTION[language].replace(" ", "_").replace("'", "''")}')`;

    await page.getByTestId("search").fill(KEY[language]);
    await page.getByTestId("results").getByRole("button").first().click();
    const key = KEY[language].replace("'", "''");
    expect(await copied(page, "copy-expression")).toBe(`${root}?['value']?[0]?['${key}']`);
    expect(await copied(page, "copy-loop-input-0")).toBe(`${root}?['value']`);
    const loop = language === "fr" ? "Appliquer_à_chacun" : "Apply_to_each";
    expect(await copied(page, "copy-loop-value")).toBe(`items('${loop}')?['${key}']`);
    expect(await copied(page, "copy-select-map")).toBe(`item()?['${key}']`);
    await accessible(page);
    await fits(page);

    await page.getByTestId("view-schema").click();
    expect(JSON.parse(await copied(page, "copy-schema"))).toEqual({ type: "string" });
    await page.getByTestId("view-table").click();
    await expect(page.getByTestId("table").locator(".absent")).toHaveCount(1);
    const separator = language === "fr" ? ";" : ",";
    const csv = await downloaded(page, "download-table");
    expect(csv.split("\r\n")[1]?.split(separator)[0]).toBe("9007199254740993");
    expect(await copied(page, "copy-table")).toContain("9007199254740995\t");
    await accessible(page);
    await fits(page);
    await page.screenshot({
      path: `test-results/table-${language}-${test.info().project.name}.png`,
      fullPage: true,
    });
  });
}

test("moves through the tree with the keyboard", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("input").fill('{"a":{"b":[1,2]},"c":null}');
  const tree = page.getByRole("tree");
  await expect(tree.getByRole("treeitem")).toHaveCount(3);
  await tree.getByRole("treeitem").first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(tree.getByRole("treeitem", { name: /^a/ })).toBeFocused();
  for (const key of ["ArrowRight", "ArrowRight", "Enter", "End"]) await page.keyboard.press(key);
  await expect(page.getByTestId("expression")).toHaveText("body('HTTP')?['a']?['b']");
  await expect(tree.getByRole("treeitem", { name: /^c/ })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Space");
  await expect(page.getByTestId("expression")).toHaveText("body('HTTP')?['a']?['b']?[1]");
  for (const key of ["ArrowLeft", "ArrowLeft"]) await page.keyboard.press(key);
  await expect(tree.getByRole("treeitem", { name: /^b/ })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await page.keyboard.press("Home");
  await expect(tree.getByRole("treeitem").first()).toBeFocused();
});

test("FICHE: adresse absente, liste vide et apostrophe", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("example").click();
  const check = page.getByTestId("check");
  await check.fill("body('HTTP')?['value']?[1]?['adresse']?['ville']");
  await expect(page.getByTestId("check-result")).toContainText("renvoie null");
  await check.fill("body('HTTP')?['value']?['adresse']");
  await expect(page.getByTestId("check-result")).toContainText(
    "même avec un point d'interrogation",
  );
  // The engine ignores the case of a name when no exact name exists.
  await check.fill("body('HTTP')?['VALUE']?[0]?.Client");
  await expect(page.getByTestId("check-result")).toContainText("La valeur existe");
  await check.fill("outputs('HTTP')?['body/value']");
  await expect(page.getByTestId("check-result")).toContainText("La valeur existe");
  await check.fill("body('HTTP')['value'][1]['adresse']");
  await expect(page.getByTestId("check-result")).toContainText("s'arrêterait");
  await check.fill("body('HTTP')?['value']?[1]?['adresse']['ville']");
  await expect(page.getByTestId("check-result")).toContainText("s'arrêterait");
  await check.fill("@{body('HTTP')?['value']?[0]?['Date d''envoi']}");
  await page.getByTestId("check-show").click();
  await expect(page.getByTestId("selected")).toContainText("2026-12-18");
  await check.fill("body('HTTP')?['value']?[1]?['lignes']");
  await page.getByTestId("check-show").click();
  await expect(page.getByTestId("loops")).toContainText("La liste est vide");
  await expect(page.getByTestId("loop-input-1")).toHaveText(
    "items('Appliquer_à_chacun')?['lignes']",
  );
  await page.getByTestId("loop-name-0").fill("L'ordre");
  await expect(page.getByTestId("loop-input-1")).toHaveText("items('L''ordre')?['lignes']");
  await page.getByTestId("view-table").click();
  await expect(page.getByTestId("table-empty")).toBeVisible();
});

test("explains an error, then formats without touching big numbers", async ({ page }) => {
  await openApp(page);
  const input = page.getByTestId("input");
  await input.fill('{"id": 12345678901234567890,\n "a": 1,}');
  await expect(page.getByTestId("error-position")).toHaveText("Ligne 2, colonne 8 :");
  await page.getByTestId("go-to-error").click();
  const selection = await input.evaluate((element: HTMLTextAreaElement) =>
    element.value.slice(element.selectionStart, element.selectionEnd),
  );
  expect(selection).toBe(",");
  await accessible(page);
  await fits(page);
  await input.fill('{"id": 12345678901234567890, "a": 1, "a": 2}');
  await expect(page.getByTestId("duplicates")).toContainText("ligne 1, colonne 38");
  await page.getByTestId("format").click();
  await expect(input).toHaveValue('{\n  "id": 12345678901234567890,\n  "a": 1,\n  "a": 2\n}');
  await page.getByTestId("compact").click();
  await expect(input).toHaveValue('{"id":12345678901234567890,"a":1,"a":2}');
  await page.getByRole("treeitem", { name: /^id/ }).click();
  await expect(page.getByTestId("precision")).toBeVisible();
  await page.getByTestId("source-root").selectOption("trigger");
  await expect(page.getByTestId("expression")).toHaveText("triggerBody()?['id']");
});

test("opens files, keeps a large one out of the text area and pages long lists", async ({
  page,
}) => {
  await openApp(page);
  const file = (text: string | Buffer) => ({
    name: "r.json",
    mimeType: "application/json",
    buffer: Buffer.from(text),
  });
  await page.getByTestId("input").fill('{"ville":"Lyon"}');
  await expect(page.getByRole("treeitem", { name: /^ville/ })).toBeVisible();
  await page.getByTestId("file").setInputFiles(file(Buffer.from([0x22, 0xe9, 0x22])));
  await expect(page.getByTestId("error")).toContainText("UTF-8");
  // A refused file leaves the pasted text alone.
  await expect(page.getByTestId("input")).toHaveValue('{"ville":"Lyon"}');
  const items = Array.from({ length: 20_000 }, (_, id) => ({ id, nom: "Client " + String(id) }));
  await page.getByTestId("file").setInputFiles(file(JSON.stringify(items)));
  await expect(page.getByTestId("large")).toBeVisible();
  await expect(page.getByRole("treeitem")).toHaveCount(102);
  await page.getByRole("treeitem").last().click();
  await expect(page.getByRole("treeitem", { name: /^\[100\]/ })).toBeFocused();
  await page.getByTestId("search").fill("client 19999");
  await page.getByTestId("results").getByRole("button").click();
  // The tree box scrolls to the row. How far the page itself moves depends on the browser.
  await expect
    .poll(() =>
      page.getByRole("treeitem", { selected: true }).evaluate((row) => {
        const box = row.closest("[role=tree]")?.getBoundingClientRect();
        const { top, bottom } = row.getBoundingClientRect();
        return box !== undefined && top >= box.top && bottom <= box.bottom;
      }),
    )
    .toBe(true);
  await expect(page.getByTestId("expression")).toHaveText("body('HTTP')?[19999]?['nom']");
  expect(JSON.parse(await downloaded(page, "download"))).toEqual(items);
});

test("reads JSON held in a text and offers a tolerant schema", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("input").fill('{"payload":"{\\"id\\":7}","prix":10,"nom":"A"}');
  await page.getByRole("treeitem", { name: /^payload/ }).click();
  await expect(page.getByTestId("json")).toHaveText("json(body('HTTP')?['payload'])");
  await accessible(page);
  await page.getByRole("treeitem", { name: /^nom/ }).click();
  await expect(page.getByTestId("embedded")).toHaveCount(0);
  await page.getByRole("treeitem").first().click();
  await page.getByTestId("view-schema").click();
  await expect(page.getByTestId("schema")).toContainText('"required"');
  await page.getByTestId("tolerant").check();
  await expect(page.getByTestId("schema")).not.toContainText('"required"');
  await expect(page.getByTestId("schema")).toContainText('"number",');
  const schema: unknown = JSON.parse(await downloaded(page, "download-schema"));
  expect(schema).toMatchObject({ properties: { prix: { type: ["number", "null"] } } });
  await accessible(page);
  await fits(page);
});

test("opens a dropped file", async ({ page }) => {
  await openApp(page);
  const dataTransfer = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(['{"ville":"Lyon"}'], "r.json", { type: "application/json" }));
    return data;
  });
  await page.getByTestId("drop").dispatchEvent("dragover", { dataTransfer });
  await page.getByTestId("drop").dispatchEvent("drop", { dataTransfer });
  await expect(page.getByRole("treeitem", { name: /^ville/ })).toBeVisible();
});

test("fits 320 CSS pixels when filled", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await page.getByTestId("example").click();
  await expect(page.getByTestId("expression")).toBeVisible();
  await accessible(page);
  for (const view of ["expression", "schema", "table"]) {
    await page.getByTestId("view-" + view).click();
    await fits(page);
  }
});

for (const width of [390, 320]) {
  test(`stacks each table row as a card at ${String(width)} CSS pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openApp(page);
    await page.getByTestId("example").click();
    await page.getByTestId("view-table").click();
    const table = page.getByTestId("table");
    const region = page.getByRole("region", { name: "2 lignes, 6 colonnes" });
    const sideways = () => region.evaluate((box) => box.scrollWidth - box.clientWidth);
    expect(await sideways()).toBeLessThanOrEqual(0);
    // Every value keeps its column name, and the header stays available to screen readers.
    const names = ["id", "client", "Date d'envoi", "adresse", "lignes", "remise"];
    await expect(table.getByRole("columnheader")).toHaveText(names);
    const labels = await table
      .getByRole("row")
      .nth(1)
      .getByRole("cell")
      .evaluateAll((cells) =>
        cells.map((cell) => getComputedStyle(cell, "::before").content.slice(1, -1)),
      );
    expect(labels).toEqual(names);
    await expect(table.locator(".absent")).toHaveCount(1);
    await region.focus();
    await expect(region).toBeFocused();
    await accessible(page);
    await fits(page);

    // Long names, values and numbers wrap. A list of plain values has no property name.
    const long = "x".repeat(120);
    const wide = [{ [long]: long, n: 1, o: { a: long } }];
    await page
      .getByTestId("input")
      .fill(JSON.stringify(wide).replace(":1,", `:${"9".repeat(80)},`));
    const wideRegion = page.getByRole("region", { name: "1 lignes, 3 colonnes" });
    await expect(wideRegion).toBeVisible();
    expect(
      await wideRegion.evaluate((box) => box.scrollWidth - box.clientWidth),
    ).toBeLessThanOrEqual(0);
    await page.getByTestId("input").fill("[1, 2]");
    await expect(table.locator("tbody td").first()).toHaveAttribute("data-label", "valeur");
  });
}

test("keeps the columns side by side on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openApp(page);
  await page.getByTestId("example").click();
  await page.getByTestId("view-table").click();
  const cells = page.getByTestId("table").locator("tbody tr").first().locator("td");
  const tops = await cells.evaluateAll((all) =>
    all.map((cell) => cell.getBoundingClientRect().top),
  );
  expect(new Set(tops).size).toBe(1);
});

test("takes a screenshot of the filled state", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("example").click();
  await expect(page.getByTestId("expression")).toBeVisible();
  await page.screenshot({
    path: `test-results/filled-${test.info().project.name}.png`,
    fullPage: true,
  });
});
