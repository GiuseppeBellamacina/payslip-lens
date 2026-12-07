// Uso locale: PAYSLIP_DIR=... npx tsx scripts/import-local.ts  — importa i PDF in data/payslips.db
import { openDb } from '../server/db.ts';
import { importDir } from '../server/import.ts';

const dir = process.env.PAYSLIP_DIR;
if (!dir) throw new Error('Imposta PAYSLIP_DIR');
const db = openDb('data/payslips.db');
for (const r of await importDir(db, dir)) console.log(r.status, r.file, r.month ?? '', r.warnings?.join('; ') ?? r.error ?? '');
console.log(db.prepare('SELECT month, part_time_pct, gross, net FROM payslip ORDER BY month').all());
console.log(db.prepare('SELECT month, kind, label, from_value, to_value FROM change_event ORDER BY month').all());
