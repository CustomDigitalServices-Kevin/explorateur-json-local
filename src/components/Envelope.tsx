import { envelopeBody } from "../core/envelope";
import type { RootKind } from "../core/expression";
import { formatJson } from "../core/format";
import type { JsonNode } from "../core/model";
import { useLocale } from "../i18n/context";
import type { DocumentSession } from "../ui/useDocument";

interface Props {
  session: DocumentSession;
  root: JsonNode;
  kind: RootKind;
}

/** The run history also shows the whole output: body() would then be read twice. */
export function Envelope({ session, root, kind }: Props) {
  const { t } = useLocale();
  const body = kind === "composed" ? null : envelopeBody(root);
  if (!body) return null;
  return (
    <div data-testid="envelope">
      <p className="warning">{t.source.envelope}</p>
      <button
        data-testid="keep-body"
        onClick={() => {
          session.load(formatJson(body));
        }}
      >
        {t.source.keepBody}
      </button>
    </div>
  );
}
