import { CopyButton } from "../ui/CopyButton";

interface Props {
  label: string;
  text: string;
  testId: string;
}

/** A labelled expression with its copy button. */
export function Code({ label, text, testId }: Props) {
  return (
    <div className="code-line">
      <p className="code-label">{label}</p>
      <code className="code" data-testid={testId}>
        {text}
      </code>
      <CopyButton text={text} testId={"copy-" + testId} subject={label} />
    </div>
  );
}
