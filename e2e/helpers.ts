import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

export async function openApp(page: Page, language: "fr" | "en" = "fr") {
  await page.goto("./?lang=" + language);
  await expect(page.getByTestId("ready")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", language);
}

export async function fits(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

export async function accessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((item) => item.id + " " + item.nodes.map((n) => n.html).join())).toEqual(
    [],
  );
}
