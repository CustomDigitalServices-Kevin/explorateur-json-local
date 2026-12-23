import { useState } from "react";
import { countCharacters } from "../core/count";
import { useLocale } from "../i18n/context";
import { CopyButton } from "./CopyButton";

export function Tool() {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const count = String(countCharacters(text));
  return (
    <section>
      <label>
        {t.input}
        <textarea
          data-testid="input"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
          }}
        />
      </label>
      <p>
        {t.count} <output data-testid="count">{count}</output>
      </p>
      <CopyButton text={count} testId="copy" />
    </section>
  );
}
