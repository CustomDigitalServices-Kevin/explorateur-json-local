import type { SearchScope } from "../core/search";

/** What the user typed next to the document. Kept while the JSON is being corrected. */
export interface Draft {
  query: string;
  scope: SearchScope;
  expression: string;
  loops: readonly string[];
}
export const EMPTY_DRAFT: Draft = { query: "", scope: "all", expression: "", loops: [] };
export interface DraftProps {
  draft: Draft;
  onDraft: (change: Partial<Draft>) => void;
}
