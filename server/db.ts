import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS payslip (
  month TEXT PRIMARY KEY, file_name TEXT, file_hash TEXT, imported_at TEXT,
  level TEXT, part_time_pct REAL, qualification TEXT, contract_type TEXT, hired_on TEXT, ends_on TEXT,
  base REAL, contingency REAL, third_element REAL, edr REAL, health_assist REAL, hourly REAL, monthly REAL,
  days_paid REAL, days_worked REAL, hours_worked REAL,
  vac_prev REAL, vac_accrued REAL, vac_used REAL, vac_balance REAL,
  rol_prev REAL, rol_accrued REAL, rol_used REAL, rol_balance REAL,
  exh_prev REAL, exh_accrued REAL, exh_used REAL, exh_balance REAL,
  gross REAL, deductions REAL, net REAL, inps_taxable REAL, tfr_base REAL, contributions_total REAL,
  taxable REAL, irpef_gross REAL, employee_deduction REAL, irpef_net REAL, ytd_taxable REAL,
  warnings TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS line_item (
  month TEXT NOT NULL REFERENCES payslip(month) ON DELETE CASCADE, code TEXT, description TEXT, unit TEXT, year INTEGER,
  quantity REAL, base REAL, deduction REAL, earning REAL, memo INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS contribution (
  month TEXT NOT NULL REFERENCES payslip(month) ON DELETE CASCADE, description TEXT, rate REAL, taxable REAL, amount REAL
);
CREATE TABLE IF NOT EXISTS change_event (
  month TEXT NOT NULL, kind TEXT NOT NULL, field TEXT NOT NULL, label TEXT, from_value TEXT, to_value TEXT
);
CREATE INDEX IF NOT EXISTS idx_line_item_month ON line_item(month);
CREATE INDEX IF NOT EXISTS idx_contribution_month ON contribution(month);
`;

/** Apre (e crea) il DB. Usare ':memory:' nei test. */
export function openDb(path: string): DatabaseSync {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}
