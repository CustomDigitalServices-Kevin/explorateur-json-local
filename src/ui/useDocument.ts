import { useEffect, useMemo, useState } from "react";
import { decodeText } from "../core/decode";
import { JsonError } from "../core/errors";
import { limits, locate, type Address, type JsonNode } from "../core/model";
import { normalizeInput, parseJsonInSlices, type ParsedJson } from "../core/parse";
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

/** An edit can remove the selected value: fall back to the root. */
function useSelection(root: JsonNode | null, address: Address) {
  return useMemo(
    () => root && (locate(root, address) ?? { node: root, path: [], hidden: false }),
    [root, address],
  );
}

export function useDocument() {
  const [text, setText] = useState("");
  const [fileError, setFileError] = useState<JsonError | null>(null);
  const [tree, setTree] = useState<TreeState>(initialTree);
  const [address, setAddress] = useState<Address>([]);
  const outcome = useParsed(text);
  const root = outcome.parsed?.root ?? null;
  const selection = useSelection(root, address);

  function edit(next: string) {
    setFileError(null);
    setText(next);
  }
  function load(next: string, selected: Address = []) {
    edit(normalizeInput(next));
    setAddress(selected);
    setTree(setOpen(reveal(initialTree, selected), selected.join(".") || "root", true));
  }
  function openFile(file: File) {
    readFile(file).then(load, (error: unknown) => {
      if (!(error instanceof JsonError)) throw error;
      setFileError(error);
    });
  }
  function show(target: Address) {
    setTree((state) => reveal(state, target));
    setAddress(target);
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
    address: selection?.path.length === 0 ? [] : address,
    selection,
    select: setAddress,
    show,
    edit,
    load,
    openFile,
  };
}
export type DocumentSession = ReturnType<typeof useDocument>;
