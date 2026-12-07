import { describe, expect, it } from 'vitest';
import { rebuildChanges } from './changes.ts';
import { openDb } from './db.ts';
import { savePayslip } from './import.ts';
import type { ParsedPayslip } from './parser/parse.ts';

const bucket = { prev: null, accrued: null, used: null, balance: null };
const slip = (month: string, o: { pt?: number; base?: number; codes?: string[] } = {}): ParsedPayslip => ({
  month,
  contract: { level: '5', partTimePct: o.pt ?? 60, qualification: 'Q', contractType: 'C', hiredOn: null, endsOn: null },
  pay: { base: o.base ?? 1000, contingency: 500, thirdElement: null, edr: null, healthAssist: null, hourly: 9, monthly: 1500 },
  work: { daysPaid: 26, daysWorked: 20, hoursWorked: 80 },
  leave: { vacation: bucket, rol: bucket, exHolidays: bucket },
  items: (o.codes ?? ['0']).map((code) => ({ code, description: `voce ${code}`, unit: null, year: null, quantity: null, base: null, deduction: null, earning: 10, memo: code === '83' })),
  contributions: [{ description: 'INPS', rate: 9.19, taxable: 1000, amount: 91.9 }],
  totals: { gross: 10, deductions: 0, net: 10, inpsTaxable: null, tfrBase: null, contributions: null, taxable: null, irpefGross: null, employeeDeduction: null, irpefNet: null, ytdTaxable: null },
  warnings: [],
});

describe('db', () => {
  it('salva e sostituisce lo stesso mese senza duplicare', () => {
    const db = openDb(':memory:');
    savePayslip(db, slip('2030-01'), { name: 'a.pdf', hash: 'h1' });
    savePayslip(db, slip('2030-01', { codes: ['0', '5'] }), { name: 'a.pdf', hash: 'h2' });
    expect(db.prepare('SELECT COUNT(*) n FROM payslip').get()).toEqual({ n: 1 });
    expect(db.prepare('SELECT COUNT(*) n FROM line_item').get()).toEqual({ n: 2 });
    expect(db.prepare('SELECT COUNT(*) n FROM contribution').get()).toEqual({ n: 1 });
  });
  it('rileva cambi tra mesi consecutivi, ignorando le voci memo', () => {
    const db = openDb(':memory:');
    savePayslip(db, slip('2030-01', { codes: ['0', '83'] }), { name: 'a', hash: '1' });
    savePayslip(db, slip('2030-02', { pt: 40, base: 1100, codes: ['0', '221'] }), { name: 'b', hash: '2' });
    rebuildChanges(db);
    const ev = db.prepare('SELECT kind, field, from_value, to_value FROM change_event ORDER BY field').all();
    expect(ev).toEqual([
      { kind: 'item_added', field: '221', from_value: null, to_value: '221' },
      { kind: 'field_changed', field: 'base', from_value: '1000', to_value: '1100' },
      { kind: 'field_changed', field: 'part_time_pct', from_value: '60', to_value: '40' },
    ]);
  });
});

describe('anticipi', () => {
  it("l'API espone l'anticipo (acconto mensilità) come campo a parte", async () => {
    const { createApp } = await import('./app.ts');
    const db = openDb(':memory:');
    const p = slip('2030-01');
    p.items.push({ code: '290', description: "ACCONTO MENSILITA' CORRENTE", unit: null, year: null, quantity: null, base: null, deduction: 500, earning: null, memo: false });
    savePayslip(db, p, { name: 'a', hash: '1' });
    const [row] = (await (await createApp(db).request('/api/payslips')).json()) as { advance: number }[];
    expect(row.advance).toBe(500);
  });
});
