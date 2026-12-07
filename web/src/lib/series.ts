import type { Payslip } from './types';

/** Asse mensile continuo dal primo all'ultimo mese: i mesi senza cedolino restano come buchi (valori null). */
export function monthAxis(rows: Payslip[]): { month: string; p: Payslip | null }[] {
  if (!rows.length) return [];
  const by = new Map(rows.map((r) => [r.month, r]));
  const out: { month: string; p: Payslip | null }[] = [];
  let [y, m] = rows[0].month.split('-').map(Number);
  const last = rows.at(-1)!.month;
  for (;;) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    out.push({ month: key, p: by.get(key) ?? null });
    if (key === last) break;
    m++; if (m > 12) { m = 1; y++; }
  }
  return out;
}

/** Scomposizione del lordo: in busta, anticipo già incassato, contributi, IRPEF, altre trattenute. */
export function breakdown(p: Payslip) {
  const gross = Math.max(p.gross ?? 0, 0);
  const contrib = p.contributions_total ?? 0;
  const irpef = p.irpef_net ?? 0;
  const advance = p.advance ?? 0;
  const ded = (p.deductions ?? 0) - advance; // trattenute vere: l'anticipo è denaro già ricevuto
  const other = Math.max(ded - contrib - irpef, 0);
  return { gross, net: p.net ?? 0, advance, received: (p.net ?? 0) + advance, contrib, irpef, other, deductions: ded };
}
