import type { SearchScope } from "../core/search";

export const VIEWS = ["expression", "schema", "table"] as const;
export type View = (typeof VIEWS)[number];

/** What the user typed or chose next to the document. Kept while the JSON is being corrected. */
export interface Draft {
  query: string;
  scope: SearchScope;
  expression: string;
  loops: readonly string[];
  view: View;
  tolerant: boolean;
}
export const EMPTY_DRAFT: Draft = {
  query: "",
  scope: "all",
  expression: "",
  loops: [],
  view: "expression",
  tolerant: false,
};
export interface DraftProps {
  draft: Draft;
  onDraft: (change: Partial<Draft>) => void;
}
