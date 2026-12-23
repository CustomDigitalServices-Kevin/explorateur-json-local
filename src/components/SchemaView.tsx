import { useMemo } from "react";
import { formatJson } from "../core/format";
import type { JsonNode } from "../core/model";
import { inferSchema } from "../core/schema";
import { useLocale } from "../i18n/context";
import { CopyButton } from "../ui/CopyButton";
import { downloadText } from "../ui/download";

const SHOWN = 20_000;

export function SchemaView({ node }: { node: JsonNode }) {
  const { t } = useLocale();
  const schema = useMemo(() => formatJson(inferSchema(node)), [node]);
  return (
    <>
      <p className="hint">{t.schema.note}</p>
      <div className="actions">
        <CopyButton text={schema} testId="copy-schema" label={t.schema.copy} />
        <button
          data-testid="download-schema"
          onClick={() => {
            downloadText(t.schema.file, schema, "application/json");
          }}
        >
          {t.schema.download}
        </button>
      </div>
      {schema.length > SHOWN && <p className="hint">{t.schema.truncated}</p>}
      <pre
        className="code"
        role="region"
        aria-label={t.result.schema}
        tabIndex={0}
        data-testid="schema"
      >
        {schema.slice(0, SHOWN)}
      </pre>
    </>
  );
}
