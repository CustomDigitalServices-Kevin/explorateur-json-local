import { useState } from "react";
import { useLocale } from "../i18n/context";

interface Props {
  text: string;
  testId: string;
  label?: string;
  /** What gets copied, for screen readers when several buttons share a label. */
  subject?: string;
}

export function CopyButton({ text, testId, label, subject }: Props) {
  const { t } = useLocale();
  // The result belongs to one text: any change clears the message.
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);
  const current = result?.text === text ? result : null;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult({ text, ok: true });
    } catch {
      setResult({ text, ok: false });
    }
  }
  return (
    <span className="copy">
      <button
        data-testid={testId}
        disabled={!text}
        aria-label={subject && `${label ?? t.shell.copy}, ${subject}`}
        onClick={() => void copy()}
      >
        {label ?? t.shell.copy}
      </button>
      <span role="status">{current && (current.ok ? t.shell.copied : t.shell.copyFailed)}</span>
    </span>
  );
}
