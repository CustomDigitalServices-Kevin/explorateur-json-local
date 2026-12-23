import { createContext, useContext } from "react";
import type { Language } from "./language";
import type { Messages } from "./messages";

interface Locale {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Messages;
}

export const LocaleContext = createContext<Locale | null>(null);

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("Missing LocaleProvider");
  return value;
}
