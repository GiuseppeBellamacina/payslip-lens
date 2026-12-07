/** Mesi (YYYY-MM) mancanti tra il primo e l'ultimo presente. */
export function missingMonths(months: string[]): string[] {
  const sorted = [...months].sort();
  if (sorted.length < 2) return [];
  const have = new Set(sorted);
  const out: string[] = [];
  let [y, m] = sorted[0].split('-').map(Number);
  const [ey, em] = sorted[sorted.length - 1].split('-').map(Number);
  while (y < ey || (y === ey && m < em)) {
    m++; if (m > 12) { m = 1; y++; }
    const key = `${y}-${String(m).padStart(2, '0')}`;
    if (!have.has(key)) out.push(key);
  }
  return out;
}
