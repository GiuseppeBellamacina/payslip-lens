import { existsSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { seedDemo } from './demo.ts';
import { startWatcher } from './watch.ts';

const demo = process.argv.includes('--demo');
const apiOnly = process.argv.includes('--api-only'); // sviluppo: l'interfaccia la serve Vite su :5173
const dir = process.env.PAYSLIP_DIR;
if (!demo && !dir) { console.error('Imposta PAYSLIP_DIR (vedi .env.example) oppure avvia la demo: npm run demo'); process.exit(1); }
const port = Number(process.env.PORT ?? 4310);
const db = openDb(demo ? 'data/demo.db' : (process.env.DB_PATH ?? 'data/payslips.db'));
const app = createApp(db, demo ? undefined : dir);
if (!apiOnly && existsSync('web/dist')) app.use('/*', serveStatic({ root: './web/dist' })); // build del frontend, se presente
if (demo) { seedDemo(db); console.log('[demo] dati fittizi caricati'); } else await startWatcher(db, dir!);
serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, () => { if (!apiOnly) console.log(`payslip-lens su http://localhost:${port}`); });
