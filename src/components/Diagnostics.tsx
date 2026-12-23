import type { RefObject } from "react";
import { excerpt, positionAt, type JsonError } from "../core/errors";
import type { ParsedJson } from "../core/parse";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";
import type { DocumentSession } from "../ui/useDocument";

type Area = RefObject<HTMLTextAreaElement | null>;

function ErrorMessage({ error, text, area }: { error: JsonError; text: string; area: Area }) {
  const { t } = useLocale();
  const { offset } = error;
  if (offset === null) return <span>{t.error[error.code]}</span>;
  const around = excerpt(text, offset);
  return (
    <>
      <strong data-testid="error-position">{fill(t.error.at, positionAt(text, offset))}</strong>{" "}
      <span>{t.error[error.code]}</span>
      <code className="excerpt" data-testid="excerpt">
        {around.before}
        <mark>{around.at || " "}</mark>
        {around.after}
      </code>
      {area.current && (
        <button
          data-testid="go-to-error"
          onClick={() => {
            area.current?.focus();
            area.current?.setSelectionRange(offset, offset + 1);
          }}
        >
          {t.error.go}
        </button>
      )}
    </>
  );
}

function Duplicates({ parsed, text }: { parsed: ParsedJson; text: string }) {
  const { t } = useLocale();
  const hidden = parsed.duplicateCount - parsed.duplicates.length;
  return (
    <div className="warning" data-testid="duplicates">
      {fill(t.duplicates.text, { count: parsed.duplicateCount })}
      <ul className="alerts">
        {parsed.duplicates.map(({ key, offset }) => (
          <li key={offset}>{fill(t.duplicates.item, { key, ...positionAt(text, offset) })}</li>
        ))}
        {hidden > 0 && <li>{fill(t.duplicates.more, { count: hidden })}</li>}
      </ul>
    </div>
  );
}

export function Diagnostics({ session, area }: { session: DocumentSession; area: Area }) {
  const { t, language } = useLocale();
  const { parsed, error, working, errorText } = session;
  const valid = parsed && !working && !error;
  const count = parsed?.nodeCount.toLocaleString(language) ?? "";
  return (
    <>
      <p role="status" className={"status" + (valid ? " ready" : "")} data-testid="status">
        {working && session.text.trim() ? t.status.working : ""}
        {valid ? fill(t.status.valid, { count }) : ""}
      </p>
      <div role="alert">
        {error && (
          <div className="warning" data-testid="error">
            <ErrorMessage error={error} text={errorText} area={area} />
          </div>
        )}
      </div>
      {valid && parsed.duplicateCount > 0 && <Duplicates parsed={parsed} text={errorText} />}
    </>
  );
}
