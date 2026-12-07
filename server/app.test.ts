import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { missingMonths } from './meta.ts';

describe('missingMonths', () => {
  it('trova i buchi, anche a cavallo d anno', () => {
    expect(missingMonths(['2025-11', '2026-02'])).toEqual(['2025-12', '2026-01']);
    expect(missingMonths(['2026-01'])).toEqual([]);
    expect(missingMonths(['2026-01', '2026-02'])).toEqual([]);
  });
});

describe('api', () => {
  it('risponde su db vuoto', async () => {
    const app = createApp(openDb(':memory:'));
    expect(await (await app.request('/api/payslips')).json()).toEqual([]);
    expect((await app.request('/api/payslips/2030-01')).status).toBe(404);
    expect(await (await app.request('/api/meta')).json()).toMatchObject({ months: 0, missing: [], anomalies: [] });
  });

  it('serve il PDF originale solo dalla cartella configurata', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'pl-'));
    writeFileSync(join(dir, 'x.pdf'), '%PDF-1.4');
    const db = openDb(':memory:');
    db.prepare("INSERT INTO payslip (month, file_name) VALUES ('2026-01', 'x.pdf'), ('2026-02', '../evil.pdf')").run();
    const app = createApp(db, dir);
    const ok = await app.request('/api/payslips/2026-01/pdf');
    expect(ok.status).toBe(200);
    expect(ok.headers.get('content-type')).toBe('application/pdf');
    expect((await app.request('/api/payslips/2026-02/pdf')).status).toBe(404); // basename: resta dentro la cartella
    expect((await createApp(db).request('/api/payslips/2026-01/pdf')).status).toBe(404); // demo: nessuna cartella
  });
});
