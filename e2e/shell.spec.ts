import { expect, test } from "@playwright/test";
import tool from "../tool.json" with { type: "json" };
import { accessible, fits, openApp } from "./helpers";

test("loads only its own files, blocks fetch and logs no error", async ({ page, baseURL }) => {
  if (!baseURL) throw Error("Missing baseURL");
  const foreign: string[] = [];
  const errors: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (!/^(blob|data|about):/.test(url) && !url.startsWith(baseURL)) foreign.push(url);
    if (request.method() !== "GET") foreign.push(request.method() + " " + url);
  });
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await openApp(page);
  expect(errors).toEqual([]);
  const refused = await page.evaluate(
    (url) =>
      fetch(url).then(
        () => false,
        () => true,
      ),
    new URL("index.html?blocked", baseURL).href,
  );
  expect(refused).toBe(true);
  expect(foreign).toEqual([]);
});

test("stores nothing but the namespaced keys", async ({ page }) => {
  await openApp(page);
  await page.getByTestId("lang-en").click();
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.filter((key) => !key.startsWith(`cds.${tool.slug}.v1.`))).toEqual([]);
});

for (const language of ["fr", "en"] as const) {
  test("is accessible and fits the viewport, " + language, async ({ page }) => {
    await openApp(page, language);
    await accessible(page);
    await fits(page);
  });
}

test("reflows at 320 CSS pixels and at 200% text size", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await openApp(page);
  await fits(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });
  await fits(page);
});
