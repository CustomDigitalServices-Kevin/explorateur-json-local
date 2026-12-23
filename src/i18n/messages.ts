import tool from "../../tool.json";
import type { Language } from "./language";
import { en } from "./en";
import { fr } from "./fr";
import { shell } from "./shell";

export const messages = { fr: { ...fr, shell: shell.fr }, en: { ...en, shell: shell.en } };
export type Messages = (typeof messages)[Language];
export const STORAGE_PREFIX = `cds.${tool.slug}.v1.`;
export const LOCALE_STORAGE_KEY = STORAGE_PREFIX + "locale";

function supported(value: string | null): value is Language {
  return value === "fr" || value === "en";
}

export function detectLocale(): Language {
  const language = new URLSearchParams(location.search).get("lang");
  if (supported(language)) return language;
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (supported(saved)) return saved;
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en";
}

export function persistLocale(language: Language) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, language);
  } catch {
    // The preference remains in memory.
  }
}
