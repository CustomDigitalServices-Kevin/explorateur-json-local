import { useMemo } from "react";
import type { JsonNode } from "../core/model";
import {
  buildTable,
  cellText,
  itemColumn,
  rowCells,
  writeTable,
  type Cell,
  type Table,
} from "../core/table";
import { fill } from "../i18n/fill";
import { useLocale } from "../i18n/context";
import { CopyButton } from "../ui/CopyButton";
import { downloadText } from "../ui/download";

const SHOWN_ROWS = 100;
const SHOWN_COLUMNS = 30;
const SHOWN_CHARACTERS = 200;

function CellContent({ cell }: { cell: Cell }) {
  const { t } = useLocale();
  if (!cell) return <em className="absent">{t.table.absent}</em>;
  if (cell.kind === "null") return <code>null</code>;
  const text = cellText(cell);
  return text.length > SHOWN_CHARACTERS ? text.slice(0, SHOWN_CHARACTERS) + "..." : text;
}

function Grid({ table }: { table: Table }) {
  const { t, language } = useLocale();
  const columns = table.columns.slice(0, SHOWN_COLUMNS);
  const rows = table.rows.slice(0, SHOWN_ROWS);
  const item = itemColumn(table, t.table.item);
  const caption = fill(t.table.caption, {
    rows: table.rows.length.toLocaleString(language),
    columns: table.columns.length,
  });
  return (
    <div className="scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="cards" data-testid="table">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((name, index) => (
              <th key={index} scope="col">
                {name ?? <em>{item}</em>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((_, index) => (
            <tr key={index}>
              {rowCells(table, index)
                .slice(0, SHOWN_COLUMNS)
                .map((cell, column) => (
                  <td key={column} className={cell?.kind} data-label={columns[column] ?? item}>
                    <span>
                      <CellContent cell={cell} />
                    </span>
                  </td>
                ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function format({ table }: ReturnType<typeof useLocale>["t"]) {
  return { separator: table.separator, decimal: table.decimal, itemHeader: table.item };
}

export function TableView({ node }: { node: JsonNode }) {
  const { t } = useLocale();
  const table = useMemo(() => buildTable(node), [node]);
  const copied = useMemo(() => writeTable(table, { ...format(t), separator: "\t" }), [table, t]);
  if (table.rows.length === 0) return <p data-testid="table-empty">{t.table.empty}</p>;
  const limited = table.rows.length > SHOWN_ROWS || table.columns.length > SHOWN_COLUMNS;
  return (
    <>
      <div className="actions">
        <CopyButton text={copied} testId="copy-table" label={t.table.copy} />
        <button
          data-testid="download-table"
          onClick={() => {
            const csv = writeTable(table, format(t));
            // The mark makes Excel read the file as UTF-8.
            downloadText(t.table.file, "\ufeff" + csv, "text/csv");
          }}
        >
          {t.table.download}
        </button>
      </div>
      {limited && (
        <p className="hint">
          {fill(t.table.limited, { rows: SHOWN_ROWS, columns: SHOWN_COLUMNS })}
        </p>
      )}
      {table.omittedColumns > 0 && (
        <p className="warning">{fill(t.table.omitted, { count: table.omittedColumns })}</p>
      )}
      <Grid table={table} />
      <p className="hint">{t.table.note}</p>
    </>
  );
}
