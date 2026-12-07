// Blocca file tracciati/staged che sembrano contenere dati personali (repo pubblico).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const RULES = [
  { name: 'IBAN', re: /\bIT\d{2}\s?[A-Z]\s?(?:\d\s?){10}(?:[A-Z0-9]\s?){12}\b/ },
  { name: 'codice fiscale', re: /\b[A-Z]{6}\d{2}[A-EHLMPR-T]\d{2}[A-Z]\d{3}[A-Z]\b/ },
];
const BAD_FILES = /\.(pdf|db|sqlite3?)$/i;

export function scanText(text) {
  return RULES.filter((r) => r.re.test(text)).map((r) => r.name);
}

function main() {
  const staged = process.argv.includes('--staged');
  const args = staged ? ['diff', '--cached', '--name-only', '--diff-filter=ACM'] : ['ls-files'];
  const files = execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
  const problems = [];
  for (const f of files) {
    if (f === 'scripts/check-privacy.mjs' || /\.test\.[tj]s$/.test(f)) continue;
    if (BAD_FILES.test(f)) { problems.push(`${f}: file dati/PDF non ammesso`); continue; }
    let text;
    try { text = readFileSync(f, 'utf8'); } catch { continue; }
    for (const n of scanText(text)) problems.push(`${f}: sembra contenere un ${n}`);
  }
  if (problems.length) {
    console.error(`Check privacy FALLITO:\n${problems.map((p) => ` - ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log(`Check privacy ok (${files.length} file)`);
}
if (process.argv[1]?.endsWith('check-privacy.mjs')) main();
