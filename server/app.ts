import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { missingMonths } from './meta.ts';

export type SyncEvent = { type: 'sync'; files: string[]; at: string };
export const bus = new EventEmitter();
export const notifySync = (files: string[]) => bus.emit('sync', { type: 'sync', files, at: new Date().toISOString() } satisfies SyncEvent);

const LIST_COLS = `month, level, part_time_pct, qualification, contract_type, hired_on, ends_on, base, contingency, third_element, edr, health_assist, hourly, monthly,
  days_paid, days_worked, hours_worked, vac_prev, vac_accrued, vac_used, vac_balance, rol_prev, rol_accrued, rol_used, rol_balance, exh_prev, exh_accrued, exh_used, exh_balance,
  gross, deductions, net, inps_taxable, tfr_base, contributions_total, taxable, irpef_gross, employee_deduction, irpef_net, ytd_taxable, warnings, imported_at,
  (SELECT COALESCE(SUM(deduction), 0) FROM line_item li WHERE li.month = payslip.month AND li.description LIKE 'acconto mensilit%') AS advance`;

/** `dir` è la cartella dei PDF: senza (demo) il cedolino originale non è disponibile. */
export function createApp(db: DatabaseSync, dir?: string) {
  const app = new Hono();
  const parse = (r: Record<string, unknown>) => ({ ...r, warnings: JSON.parse(String(r.warnings ?? '[]')) });

  app.get('/api/payslips', (c) => c.json((db.prepare(`SELECT ${LIST_COLS} FROM payslip ORDER BY month`).all() as Record<string, unknown>[]).map(parse)));

  app.get('/api/payslips/:month', (c) => {
    const month = c.req.param('month');
    const row = db.prepare(`SELECT ${LIST_COLS} FROM payslip WHERE month = ?`).get(month) as Record<string, unknown> | undefined;
    if (!row) return c.json({ error: 'not found' }, 404);
    return c.json({
      ...parse(row),
      items: db.prepare('SELECT code, description, unit, year, quantity, base, deduction, earning, memo FROM line_item WHERE month = ?').all(month),
      contributions: db.prepare('SELECT description, rate, taxable, amount FROM contribution WHERE month = ?').all(month),
    });
  });

  app.get('/api/payslips/:month/pdf', async (c) => {
    const row = db.prepare('SELECT file_name FROM payslip WHERE month = ?').get(c.req.param('month')) as { file_name: string | null } | undefined;
    if (!dir || !row?.file_name) return c.json({ error: 'not found' }, 404);
    try {
      const pdf = await readFile(join(dir, basename(row.file_name))); // basename: niente path traversal
      return c.body(new Uint8Array(pdf), 200, { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline' });
    } catch { return c.json({ error: 'file non trovato' }, 404); }
  });

  app.get('/api/items', (c) => c.json(db.prepare('SELECT month, code, description, unit, year, quantity, base, deduction, earning, memo FROM line_item ORDER BY month, rowid').all()));
  app.get('/api/contributions', (c) => c.json(db.prepare('SELECT month, description, rate, taxable, amount FROM contribution ORDER BY month, rowid').all()));
  app.get('/api/changes', (c) => c.json(db.prepare('SELECT month, kind, field, label, from_value AS "from", to_value AS "to" FROM change_event ORDER BY month, rowid').all()));

  app.get('/api/meta', (c) => {
    const rows = db.prepare('SELECT month, warnings FROM payslip ORDER BY month').all() as { month: string; warnings: string }[];
    return c.json({
      pdf: Boolean(dir), months: rows.length, first: rows[0]?.month ?? null, last: rows.at(-1)?.month ?? null,
      missing: missingMonths(rows.map((r) => r.month)),
      anomalies: rows.flatMap((r) => (JSON.parse(r.warnings) as string[]).map((w) => ({ month: r.month, warning: w }))),
    });
  });

  app.get('/api/events', (c) =>
    streamSSE(c, async (stream) => {
      const onSync = (e: SyncEvent) => void stream.writeSSE({ event: 'sync', data: JSON.stringify(e) });
      bus.on('sync', onSync);
      stream.onAbort(() => { bus.off("sync", onSync); });
      await stream.writeSSE({ event: 'hello', data: 'ok' });
      while (!stream.aborted) { await stream.sleep(15000); await stream.writeSSE({ event: 'ping', data: '' }); }
    }),
  );
  return app;
}
