import type { DatabaseSync } from 'node:sqlite';
import { rebuildChanges } from './changes.ts';
import { savePayslip } from './import.ts';
import type { ParsedPayslip } from './parser/parse.ts';

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Popola il DB con un anno di cedolini FITTIZI (nessun dato reale): serve a demo, screenshot e README. */
export function seedDemo(db: DatabaseSync): void {
  db.exec('DELETE FROM payslip; DELETE FROM change_event;');
  const months = ['2025-01', '2025-02', '2025-03', '2025-04', '2025-05', '2025-06', '2025-09', '2025-10', '2025-11', '2025-12'];
  let vac = 12, rol = 6;
  months.forEach((month, i) => {
    const raise = i >= 6 ? 1.03 : 1;
    const base = r2(1180 * raise), cont = 520;
    const hourly = r2((base + cont) / 168);
    const pt = i >= 6 ? 80 : 100;
    const worked = Math.round(168 * (pt / 100)) - (i % 4 === 2 ? 8 : 0);
    const gross = r2(hourly * worked + (month.endsWith('-12') ? 900 : 0));
    const contrib = r2(gross * 0.0919 + gross * 0.0057);
    const irpef = r2(Math.max(gross - contrib - 700, 0) * 0.23 * 0.6);
    const advance = i === 3 ? 150 : 0;
    const ded = r2(contrib + irpef + advance);
    const used = i % 4 === 2 ? 8 : 0;
    vac = r2(vac + 8.67 * (pt / 100) - used); rol = r2(rol + 3.5 * (pt / 100));
    const p: ParsedPayslip = {
      month,
      contract: { level: '4', partTimePct: pt, qualification: 'Impiegato', contractType: 'Commercio e terziario', hiredOn: '1/01/2025', endsOn: '31/12/2026' },
      pay: { base, contingency: cont, thirdElement: 2.07, edr: 4.9, healthAssist: 16, hourly, monthly: r2(base + cont) },
      work: { daysPaid: 26, daysWorked: Math.round(worked / 8), hoursWorked: worked },
      leave: {
        vacation: { prev: 2.4, accrued: r2(vac + used), used: used || null, balance: vac },
        rol: { prev: null, accrued: rol, used: null, balance: rol },
        exHolidays: { prev: 1, accrued: r2(1 + i * 0.9), used: null, balance: r2(1 + i * 0.9) },
      },
      items: [
        { code: '0', description: 'Retribuzione ordinaria', unit: 'ORE', year: null, quantity: worked, base: hourly, deduction: null, earning: r2(hourly * worked), memo: false },
        ...(used ? [{ code: '200', description: 'Ferie godute', unit: 'ORE', year: null, quantity: used, base: hourly, deduction: null, earning: null, memo: false }] : []),
        ...(month.endsWith('-12') ? [{ code: '250', description: '13.ma mensilita\'', unit: 'RATEI', year: null, quantity: 12, base: null, deduction: null, earning: 900, memo: false }] : []),
        ...(advance ? [{ code: '290', description: 'Acconto mensilita\' corrente', unit: null, year: null, quantity: null, base: null, deduction: advance, earning: null, memo: false }] : []),
        { code: '83', description: 'Quota TFR vers. al F.Tesoreria', unit: null, year: null, quantity: null, base: null, deduction: null, earning: r2(gross * 0.0691), memo: true },
      ],
      contributions: [{ description: 'INPS', rate: 9.19, taxable: gross, amount: r2(gross * 0.0919) }, { description: 'FONDO INTEGR. SALARIALE', rate: 0.57, taxable: gross, amount: r2(gross * 0.0057) }],
      totals: { gross, deductions: ded, net: r2(gross - ded), inpsTaxable: gross, tfrBase: gross, contributions: contrib, taxable: r2(gross - contrib), irpefGross: r2(irpef * 1.6), employeeDeduction: 160.68, irpefNet: irpef, ytdTaxable: r2((gross - contrib) * (i + 1)) },
      warnings: [],
    };
    savePayslip(db, p, { name: `demo-${month}.pdf`, hash: `demo-${month}` });
  });
  rebuildChanges(db);
}
