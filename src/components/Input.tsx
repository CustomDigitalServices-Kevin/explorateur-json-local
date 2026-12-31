import { useRef, useState, type RefObject } from "react";
import exampleEn from "../../examples/orders-en.json?raw";
import exampleFr from "../../examples/commandes.json?raw";
import { formatJson } from "../core/format";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";
import { downloadText } from "../ui/download";
import { TEXT_AREA_LIMIT, type DocumentSession } from "../ui/useDocument";
import { Diagnostics } from "./Diagnostics";

/** Address of the first order's customer in both examples. */
const EXAMPLE_SELECTION = [1, 0, 1];

function TextInput({
  session,
  area,
}: {
  session: DocumentSession;
  area: RefObject<HTMLTextAreaElement | null>;
}) {
  const { t, language } = useLocale();
  if (session.large) {
    const size = session.text.length.toLocaleString(language);
    return <p data-testid="large">{fill(t.input.large, { size })}</p>;
  }
  return (
    <label>
      {t.input.label}
      <textarea
        ref={area}
        className="code"
        data-testid="input"
        spellCheck={false}
        autoComplete="off"
        placeholder={t.input.placeholder}
        value={session.text}
        onChange={(event) => {
          session.edit(event.target.value);
        }}
        onPaste={(event) => {
          const pasted = event.clipboardData.getData("text/plain");
          if (pasted.length <= TEXT_AREA_LIMIT) return;
          event.preventDefault();
          session.load(pasted);
        }}
      />
    </label>
  );
}

function OpenButtons({ session }: { session: DocumentSession }) {
  const { t, language } = useLocale();
  const file = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={file}
        type="file"
        hidden
        data-testid="file"
        aria-label={t.input.browse}
        accept=".json,.txt,application/json"
        onChange={(event) => {
          const next = event.target.files?.[0];
          if (next) session.openFile(next);
          event.target.value = "";
        }}
      />
      <button data-testid="browse" onClick={() => file.current?.click()}>
        {t.input.browse}
      </button>
      <button
        className={session.text ? "" : "primary"}
        data-testid="example"
        onClick={() => {
          session.load(language === "fr" ? exampleFr : exampleEn, EXAMPLE_SELECTION);
        }}
      >
        {t.input.example}
      </button>
    </>
  );
}

interface Props {
  session: DocumentSession;
  /** Forgets what was typed next to the document. */
  onClear: () => void;
}

function DocumentButtons({ session, onClear }: Props) {
  const { t } = useLocale();
  const root = session.working ? undefined : session.parsed?.root;
  const rewrite = (indent: string) => () => {
    if (root) session.edit(formatJson(root, indent));
  };
  return (
    <>
      {!session.large && (
        <>
          <button data-testid="format" disabled={!root} onClick={rewrite("  ")}>
            {t.input.format}
          </button>
          <button data-testid="compact" disabled={!root} onClick={rewrite("")}>
            {t.input.compact}
          </button>
        </>
      )}
      <button
        data-testid="download"
        disabled={!root}
        onClick={() => {
          if (root) downloadText(t.input.file, formatJson(root), "application/json");
        }}
      >
        {t.input.download}
      </button>
      <button
        data-testid="clear"
        onClick={() => {
          session.load("");
          onClear();
        }}
      >
        {t.input.clear}
      </button>
    </>
  );
}

export function Input({ session, onClear }: Props) {
  const { t } = useLocale();
  const area = useRef<HTMLTextAreaElement>(null);
  const [drag, setDrag] = useState(false);
  return (
    <section
      className={"json-input" + (drag ? " drag" : "")}
      aria-labelledby="input-heading"
      data-testid="drop"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => {
        setDrag(false);
      }}
      onDrop={(event) => {
        setDrag(false);
        const file = event.dataTransfer.files[0];
        if (!file) return;
        event.preventDefault();
        session.openFile(file);
      }}
    >
      <h2 id="input-heading">
        <span className="step">1</span>
        {t.input.heading}
      </h2>
      <TextInput session={session} area={area} />
      <div className="actions">
        <OpenButtons session={session} />
        {session.text && <DocumentButtons session={session} onClear={onClear} />}
      </div>
      <Diagnostics session={session} area={area} />
    </section>
  );
}
