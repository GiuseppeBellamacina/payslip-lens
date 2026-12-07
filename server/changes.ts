import type { DatabaseSync } from 'node:sqlite';

export interface ChangeEvent { month: string; kind: 'field_changed' | 'item_added' | 'item_removed'; field: string; label: string; from: string | null; to: string | null }

const FIELDS: [string, string][] = [
  ['level', 'Livello'], ['part_time_pct', 'Part-time %'], ['qualification', 'Qualifica'], ['contract_type', 'Contratto'], ['ends_on', 'Scadenza contratto'],
  ['base', 'Retribuzione base'], ['contingency', 'Indennità di contingenza'], ['third_element', 'Terzo elemento'], ['edr', 'E.D.R.'], ['hourly', 'Retribuzione oraria'],
];

type Row = Record<string, string | number | null>;
const s = (v: unknown) => (v === null || v === undefined ? null : String(v));

/** Differenze tra due mesi consecutivi (nell'elenco dei cedolini presenti). Le voci si confrontano per codice, ignorando le memo. */
export function diffMonths(prev: Row, cur: Row, prevCodes: Map<string, string>, curCodes: Map<string, string>): ChangeEvent[] {
  const month = String(cur.month);
  const out: ChangeEvent[] = [];
  for (const [field, label] of FIELDS) {
    if (s(prev[field]) !== s(cur[field])) out.push({ month, kind: 'field_changed', field, label, from: s(prev[field]), to: s(cur[field]) });
  }
  for (const [code, desc] of curCodes) if (!prevCodes.has(code)) out.push({ month, kind: 'item_added', field: code, label: desc, from: null, to: code });
  for (const [code, desc] of prevCodes) if (!curCodes.has(code)) out.push({ month, kind: 'item_removed', field: code, label: desc, from: code, to: null });
  return out;
}

/** Ricalcola da zero la tabella change_event. */
export function rebuildChanges(db: DatabaseSync): void {
  const slips = db.prepare('SELECT * FROM payslip ORDER BY month').all() as Row[];
  const itemStmt = db.prepare('SELECT code, description FROM line_item WHERE month = ? AND memo = 0');
  const codes = (m: string) => new Map((itemStmt.all(m) as { code: string; description: string }[]).map((r) => [r.code, r.description]));
  const insert = db.prepare('INSERT INTO change_event (month, kind, field, label, from_value, to_value) VALUES (?,?,?,?,?,?)');
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM change_event');
    for (let i = 1; i < slips.length; i++) {
      for (const e of diffMonths(slips[i - 1], slips[i], codes(String(slips[i - 1].month)), codes(String(slips[i].month))))
        insert.run(e.month, e.kind, e.field, e.label, e.from, e.to);
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}
