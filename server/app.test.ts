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
});
