export type Language = "fr" | "en";

/** Same keys as the French dictionary, any text. */
export type Dictionary<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : Dictionary<T[K]>;
};
