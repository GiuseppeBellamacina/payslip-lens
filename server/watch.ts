import { basename } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import chokidar from 'chokidar';
import { notifySync } from './app.ts';
import { rebuildChanges } from './changes.ts';
import { importDir, importFile } from './import.ts';

const isPdf = (p: string) => /\.pdf$/i.test(p);

/** Importa la cartella, poi osserva aggiunte/modifiche/rimozioni dei PDF e notifica i client. */
export async function startWatcher(db: DatabaseSync, dir: string) {
  const first = await importDir(db, dir);
  console.log(`[sync] ${first.filter((r) => r.status === 'imported').length} importati, ${first.filter((r) => r.status === 'error').length} errori`);
  for (const r of first.filter((x) => x.status === 'error')) console.warn(`[sync] ${r.file}: ${r.error}`);

  const w = chokidar.watch(dir, { ignoreInitial: true, depth: 0, awaitWriteFinish: { stabilityThreshold: 600, pollInterval: 100 } });
  const onFile = async (p: string) => {
    if (!isPdf(p)) return;
    const r = await importFile(db, p);
    console.log(`[sync] ${r.file}: ${r.status}${r.month ? ` ${r.month}` : ''}${r.error ? ` ${r.error}` : ''}${r.warnings?.length ? ` ⚠ ${r.warnings.join('; ')}` : ''}`);
    if (r.status !== 'unchanged') notifySync([r.file]);
  };
  w.on('add', onFile).on('change', onFile).on('unlink', (p) => {
    if (!isPdf(p)) return;
    db.prepare('DELETE FROM payslip WHERE file_name = ?').run(basename(p));
    rebuildChanges(db);
    notifySync([basename(p)]);
  });
  return w;
}
