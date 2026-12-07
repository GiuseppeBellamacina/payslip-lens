// Uso locale: npx tsx scripts/parse-local.ts <file.pdf>  — stampa riepilogo e warning (nessun dato anagrafico).
import { readFileSync } from 'node:fs';
import { extractItems } from '../server/parser/pdf.ts';
import { parsePayslip } from '../server/parser/parse.ts';

for (const f of process.argv.slice(2)) {
  const p = parsePayslip(await extractItems(new Uint8Array(readFileSync(f))));
  console.log(p.month, 'netto', p.totals.net, 'lordo', p.totals.gross, 'voci', p.items.length, 'warn', p.warnings);
}
