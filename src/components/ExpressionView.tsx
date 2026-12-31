import { useMemo } from "react";
import { holdsJson } from "../core/embedded";
import {
  MAX_EXPRESSION,
  isRepeated,
  loopDepth,
  MAX_FIELDS,
  loopNames,
  pathExpression,
  planLoops,
  type LoopPlan,
  type Source,
} from "../core/expression";
import { listIssues } from "../core/lists";
import type { JsonNode, Located } from "../core/model";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";
import type { DraftProps } from "../ui/draft";
import { CopyButton } from "../ui/CopyButton";
import { NameWarnings } from "./SourceFields";
import { Code } from "./Code";

function LoopFields({ plan, node }: { plan: LoopPlan; node: JsonNode }) {
  const { t } = useLocale();
  const emptyList = node.kind === "array" && node.items.length === 0;
  const embedded = useMemo(() => holdsJson(node), [node]);
  return (
    <>
      <Code
        label={plan.fields.length > 0 || emptyList ? t.loop.item : t.loop.value}
        text={plan.value}
        testId="loop-value"
      />
      {embedded && (
        <Code
          label={t.result.embedded}
          text={`if(empty(${plan.value}), null, json(${plan.value}))`}
          testId="loop-json"
        />
      )}
      {emptyList && <p className="warning">{t.loop.empty}</p>}
      {plan.fields.length > 0 && (
        <>
          <h4>{t.loop.fields}</h4>
          <div data-testid="loop-fields">
            {plan.fields.map(({ key, expression }, index) => (
              <Code key={key} label={key} text={expression} testId={"field-" + String(index)} />
            ))}
          </div>
          {plan.fields.length === MAX_FIELDS && (
            <p className="hint">{fill(t.loop.more, { count: MAX_FIELDS })}</p>
          )}
        </>
      )}
    </>
  );
}

function WithoutLoop({ plan }: { plan: LoopPlan }) {
  const { t } = useLocale();
  if (!plan.select || !plan.first) return null;
  return (
    <>
      <h3>{t.loop.without}</h3>
      <p className="hint">{t.loop.selectNote}</p>
      <Code label={t.loop.from} text={plan.select.from} testId="select-from" />
      <Code label={t.loop.map} text={plan.select.map} testId="select-map" />
      <Code label={t.loop.first} text={plan.first} testId="first" />
    </>
  );
}

/** The sample shows another item on which these expressions would stop the flow. */
function LoopWarnings({ root, selection }: { root: JsonNode; selection: Located }) {
  const { t } = useLocale();
  const { path, node } = selection;
  const issues = useMemo(() => listIssues(root, path, node), [root, path, node]);
  return (
    <div data-testid="loop-warnings">
      {issues.mixed && <p className="warning">{t.loop.mixed}</p>}
      {issues.noList && <p className="warning">{t.loop.noList}</p>}
    </div>
  );
}

interface Props extends DraftProps {
  root: JsonNode;
  source: Source;
  selection: Located;
}

function Loops({ root, source, selection, draft, onDraft }: Props) {
  const { t } = useLocale();
  const custom = draft.loops;
  const count = loopDepth(selection.path, selection.node);
  const names = loopNames(custom, t.loop.base, count);
  const plan = planLoops(source, selection.path, selection.node, names);
  if (!plan) return null;
  return (
    <div data-testid="loops">
      <h3>{count > 1 ? fill(t.loop.headingNested, { count }) : t.loop.heading}</h3>
      <LoopWarnings root={root} selection={selection} />
      {plan.loops.map(({ name, input }, level) => (
        <div key={level} className="loop">
          <label>
            {count > 1 ? fill(t.loop.name, { level: level + 1 }) : t.loop.nameOne}
            <input
              data-testid={"loop-name-" + String(level)}
              autoComplete="off"
              placeholder={names[level]}
              value={custom[level] ?? ""}
              onChange={(event) => {
                const next = Array.from({ length: count }, (_, index) => custom[index] ?? "");
                next[level] = event.target.value;
                onDraft({ loops: next });
              }}
            />
          </label>
          <NameWarnings action={name} />
          {isRepeated(names, level) && <p className="warning">{t.loop.repeated}</p>}
          <Code
            label={fill(t.loop.input, { name })}
            text={input}
            testId={"loop-input-" + String(level)}
          />
        </div>
      ))}
      <LoopFields plan={plan} node={selection.node} />
      <WithoutLoop plan={plan} />
    </div>
  );
}

/** APIs and Power Apps often send JSON as a text: the flow must read it with json() first. */
function EmbeddedJson({ node, expression }: { node: JsonNode; expression: string }) {
  const { t } = useLocale();
  const embedded = useMemo(() => holdsJson(node), [node]);
  if (!embedded || node.kind !== "string") return null;
  return (
    <div data-testid="embedded">
      <Code label={t.result.embedded} text={`json(${expression})`} testId="json" />
      <p className="hint">{t.result.embeddedNote}</p>
      <CopyButton text={node.value} testId="copy-embedded" label={t.result.embeddedCopy} />
    </div>
  );
}

export function ExpressionView({ root, source, selection, ...draft }: Props) {
  const { t } = useLocale();
  const expression = pathExpression(source, selection.path);
  return (
    <>
      <Code label={t.result.path} text={expression} testId="expression" />
      <p className="hint">{t.result.paste}</p>
      {expression.length > MAX_EXPRESSION && <p className="warning">{t.result.tooLong}</p>}
      {selection.node.kind === "null" && (
        <>
          <p className="hint">{t.result.nullNote}</p>
          <Code
            label={t.result.fallback}
            text={`coalesce(${expression}, '${t.result.fallbackText}')`}
            testId="fallback"
          />
        </>
      )}
      <EmbeddedJson node={selection.node} expression={expression} />
      <Loops root={root} source={source} selection={selection} {...draft} />
    </>
  );
}
