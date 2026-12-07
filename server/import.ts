import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { rebuildChanges } from './changes.ts';
import { extractItems } from './parser/pdf.ts';
import { PARSER_VERSION, parsePayslip, type ParsedPayslip } from './parser/parse.ts';

export type ImportResult = { file: string; status: 'imported' | 'unchanged' | 'error'; month?: string; warnings?: string[]; error?: string };

/** Salva (sostituendo il mese se esiste) un cedolino già interpretato. Non salva dati anagrafici. */
export function savePayslip(db: DatabaseSync, p: ParsedPayslip, file: { name: string; hash: string }): void {
  const { contract: c, pay, work, leave, totals: t } = p;
  const lv = (b: ParsedPayslip['leave']['vacation']) => [b.prev, b.accrued, b.used, b.balance];
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM payslip WHERE month = ?').run(p.month); // cascade su voci e contributi
    db.prepare(`INSERT INTO payslip VALUES (${new Array(44).fill('?').join(',')})`).run(
      p.month, file.name, file.hash, new Date().toISOString(),
      c.level, c.partTimePct, c.qualification, c.contractType, c.hiredOn, c.endsOn,
      pay.base, pay.contingency, pay.thirdElement, pay.edr, pay.healthAssist, pay.hourly, pay.monthly,
      work.daysPaid, work.daysWorked, work.hoursWorked,
      ...lv(leave.vacation), ...lv(leave.rol), ...lv(leave.exHolidays),
      t.gross, t.deductions, t.net, t.inpsTaxable, t.tfrBase, t.contributions,
      t.taxable, t.irpefGross, t.employeeDeduction, t.irpefNet, t.ytdTaxable, JSON.stringify(p.warnings),
    );
    const li = db.prepare('INSERT INTO line_item VALUES (?,?,?,?,?,?,?,?,?,?)');
    for (const i of p.items) li.run(p.month, i.code, i.description, i.unit, i.year, i.quantity, i.base, i.deduction, i.earning, i.memo ? 1 : 0);
    const ci = db.prepare('INSERT INTO contribution VALUES (?,?,?,?,?)');
    for (const k of p.contributions) ci.run(p.month, k.description, k.rate, k.taxable, k.amount);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
}

/** Importa un PDF: idempotente (stesso hash = nessuna modifica). */
export async function importFile(db: DatabaseSync, path: string): Promise<ImportResult> {
  const file = basename(path);
  try {
    const bytes = readFileSync(path);
    const hash = `${createHash('sha256').update(bytes).digest('hex')}:v${PARSER_VERSION}`;
    if (db.prepare('SELECT 1 FROM payslip WHERE file_hash = ?').get(hash)) return { file, status: 'unchanged' };
    const parsed = parsePayslip(await extractItems(new Uint8Array(bytes)));
    savePayslip(db, parsed, { name: file, hash });
    rebuildChanges(db);
    return { file, status: 'imported', month: parsed.month, warnings: parsed.warnings };
  } catch (e) {
    return { file, status: 'error', error: e instanceof Error ? e.message : String(e) };
  }
}

export async function importDir(db: DatabaseSync, dir: string): Promise<ImportResult[]> {
  const out: ImportResult[] = [];
  for (const f of readdirSync(dir).filter((n) => /\.pdf$/i.test(n)).sort()) out.push(await importFile(db, join(dir, f)));
  return out;
}
