import { useEffect, useMemo, useState } from "react";
import { decodeText } from "../core/decode";
import { JsonError } from "../core/errors";
import { findAddress, limits, locate, type Address, type JsonNode, type Path } from "../core/model";
import { normalizeInput, parseJson, parseJsonInSlices, type ParsedJson } from "../core/parse";
import { initialTree, reveal, setOpen, type TreeState } from "../core/tree";

/** Longer texts would make the text area slow. */
export const TEXT_AREA_LIMIT = 200_000;

interface Outcome {
  text: string;
  parsed: ParsedJson | null;
  error: JsonError | null;
}
const NOTHING: Outcome = { text: "", parsed: null, error: null };

/** Parses in slices after a short pause, so that typing and scrolling stay smooth. */
function useParsed(text: string) {
  const [outcome, setOutcome] = useState(NOTHING);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      parseJsonInSlices(text, controller.signal).then(
        (parsed) => {
          if (parsed && !controller.signal.aborted) setOutcome({ text, parsed, error: null });
        },
        (error: unknown) => {
          if (!(error instanceof JsonError)) throw error;
          if (!controller.signal.aborted) setOutcome({ text, parsed: null, error });
        },
      );
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text]);
  return outcome;
}

async function readFile(file: File) {
  if (file.size > limits.size) throw new JsonError("tooLarge");
  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    throw new JsonError("unreadable");
  }
  const text = decodeText(new Uint8Array(buffer));
  if (!text.trim()) throw new JsonError("empty");
  return text;
}

interface Target {
  address: Address;
  /** Null when the document was not read yet. */
  path: Path | null;
}

/** An edit can move the selected value, or remove it: follow its path, else fall back to the root. */
function resolve(root: JsonNode, { address, path }: Target) {
  const here = locate(root, address);
  const same = !path || JSON.stringify(here?.path) === JSON.stringify(path);
  if (here && same) return { address, selection: here };
  const moved = (path && findAddress(root, path)) ?? [];
  return { address: moved, selection: locate(root, moved) };
}

export function useDocument() {
  const [text, setText] = useState("");
  const [fileError, setFileError] = useState<JsonError | null>(null);
  const [tree, setTree] = useState<TreeState>(initialTree);
  const [target, setTarget] = useState<Target>({ address: [], path: null });
  const outcome = useParsed(text);
  const root = outcome.parsed?.root ?? null;
  const { address, selection } = useMemo(
    () => (root ? resolve(root, target) : { address: target.address, selection: null }),
    [root, target],
  );

  // The value moved: keep its new place, and show its row in the tree.
  if (address !== target.address && address.length > 0) {
    setTarget({ ...target, address });
    setTree(reveal(tree, address));
  }

  function edit(next: string) {
    setFileError(null);
    setText(next);
  }
  function load(next: string, selected: Address = []) {
    edit(normalizeInput(next));
    // Only the built-in example comes with a selection: it is small and valid.
    const path = selected.length > 0 ? locate(parseJson(next).root, selected)?.path : null;
    setTarget({ address: selected, path: path ?? null });
    setTree(setOpen(reveal(initialTree, selected), selected.join(".") || "root", true));
  }
  function openFile(file: File) {
    readFile(file).then(load, (error: unknown) => {
      if (!(error instanceof JsonError)) throw error;
      setFileError(error);
    });
  }
  function select(next: Address) {
    setTarget({ address: next, path: (root && locate(root, next)?.path) ?? null });
  }
  function show(next: Address) {
    setTree((state) => reveal(state, next));
    select(next);
  }
  return {
    text,
    large: text.length > TEXT_AREA_LIMIT,
    working: outcome.text !== text,
    error: fileError ?? (text.trim() && outcome.text.trim() ? outcome.error : null),
    parsed: outcome.parsed,
    errorText: outcome.text,
    tree,
    setTree,
    address,
    selection,
    select,
    show,
    edit,
    load,
    openFile,
  };
}
export type DocumentSession = ReturnType<typeof useDocument>;
