// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test } from "vitest";
import { LocaleProvider } from "../i18n/LocaleProvider";
import { LOCALE_STORAGE_KEY, messages } from "../i18n/messages";
import { App } from "../ui/App";

beforeEach(() => {
  localStorage.setItem(LOCALE_STORAGE_KEY, "fr");
});
afterEach(() => {
  cleanup();
  localStorage.clear();
});

function paths(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, entry]: [string, unknown]) =>
    typeof entry === "object" && entry !== null ? paths(entry, prefix + key + ".") : [prefix + key],
  );
}

test("switches the whole interface to English and remembers it", async () => {
  render(
    <LocaleProvider>
      <App />
    </LocaleProvider>,
  );
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(messages.fr.title);
  await userEvent.click(screen.getByTestId("lang-en"));
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(messages.en.title);
  expect(document.documentElement.lang).toBe("en");
  expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
});

test("both dictionaries hold the same keys, no empty text and no long dash", () => {
  expect(paths(messages.en)).toEqual(paths(messages.fr));
  const text = JSON.stringify(messages);
  expect(text).not.toMatch(/[\u2013\u2014]/);
  expect(text).not.toContain('""');
});
