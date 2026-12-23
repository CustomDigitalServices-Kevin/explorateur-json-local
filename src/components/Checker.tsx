import { useState } from "react";
import { checkExpression, type Check } from "../core/evaluate";
import type { RootKind } from "../core/expression";
import type { JsonNode } from "../core/model";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";
import type { DocumentSession } from "../ui/useDocument";

function useMessage() {
  const { t } = useLocale();
  return (check: Check) => {
    if (check.status === "unproven") return fill(t.check.unproven, { at: check.at });
    if (check.status !== "missing") return t.check[check.status];
    const text = check.fails ? t.check.fails : check.index ? t.check.missingIndex : t.check.missing;
    return fill(text, { at: check.at });
  };
}

interface Props {
  session: DocumentSession;
  root: JsonNode;
  kind: RootKind;
}

/** Follows an expression copied from a flow, to see where it finds nothing. */
export function Checker({ session, root, kind }: Props) {
  const { t } = useLocale();
  const message = useMessage();
  const [expression, setExpression] = useState("");
  const check = expression.trim() ? checkExpression(expression, root, kind) : null;
  return (
    <div className="checker">
      <label>
        {t.check.label}
        <input
          className="code"
          data-testid="check"
          autoComplete="off"
          spellCheck={false}
          placeholder={t.check.placeholder}
          value={expression}
          onChange={(event) => {
            setExpression(event.target.value);
          }}
        />
      </label>
      <p role="status" className="hint" data-testid="check-result">
        {check && message(check)}
      </p>
      {check?.status === "found" && (
        <button
          data-testid="check-show"
          onClick={() => {
            session.show(check.address);
          }}
        >
          {t.check.show}
        </button>
      )}
    </div>
  );
}
