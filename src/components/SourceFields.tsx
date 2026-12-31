import { checkName, toReference, type RootKind, type Source } from "../core/expression";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";

const ROOTS = ["body", "outputs", "composed", "trigger"] as const satisfies readonly RootKind[];

export function NameWarnings({ action }: { action: string }) {
  const { t } = useLocale();
  const { tooLong, refused } = checkName(action);
  return (
    <>
      {tooLong && <p className="warning">{t.source.tooLong}</p>}
      {refused.length > 0 && (
        <p className="warning">{fill(t.source.refused, { characters: refused.join(" ") + "." })}</p>
      )}
    </>
  );
}

function NameHelp({ action }: { action: string }) {
  const { t } = useLocale();
  if (checkName(action).empty) return <p className="warning">{t.source.empty}</p>;
  return (
    <>
      <p className="hint">{fill(t.source.reference, { name: toReference(action) })}</p>
      <NameWarnings action={action} />
    </>
  );
}

interface Props {
  source: Source;
  onChange: (source: Source) => void;
}

export function SourceFields({ source, onChange }: Props) {
  const { t } = useLocale();
  return (
    <div className="source">
      <label>
        {t.source.root}
        <select
          data-testid="source-root"
          value={source.root}
          onChange={(event) => {
            const root = ROOTS.find((item) => item === event.target.value) ?? "body";
            onChange({ ...source, root });
          }}
        >
          {ROOTS.map((item) => (
            <option key={item} value={item}>
              {t.source[item]}
            </option>
          ))}
        </select>
      </label>
      {source.root !== "trigger" && (
        <>
          <label>
            {t.source.action}
            <input
              data-testid="action"
              autoComplete="off"
              spellCheck={false}
              value={source.action}
              onChange={(event) => {
                onChange({ ...source, action: event.target.value });
              }}
            />
          </label>
          <div role="status" data-testid="name-help">
            <NameHelp action={source.action} />
          </div>
        </>
      )}
    </div>
  );
}
