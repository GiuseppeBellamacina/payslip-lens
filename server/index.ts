import { existsSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { startWatcher } from './watch.ts';

const dir = process.env.PAYSLIP_DIR;
if (!dir) { console.error('Imposta PAYSLIP_DIR (vedi .env.example)'); process.exit(1); }
const port = Number(process.env.PORT ?? 4310);
const db = openDb(process.env.DB_PATH ?? 'data/payslips.db');
const app = createApp(db);
if (existsSync('web/dist')) app.use('/*', serveStatic({ root: './web/dist' })); // build del frontend, se presente
await startWatcher(db, dir);
serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, () => console.log(`payslip-lens su http://localhost:${port}`));
