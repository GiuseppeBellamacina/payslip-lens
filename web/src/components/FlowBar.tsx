import { motion } from 'motion/react';
import { money } from '../lib/format';
import { breakdown } from '../lib/series';
import type { Payslip } from '../lib/types';

/** Momento della pagina: il lordo si scompone in netto e trattenute, i segmenti crescono in sequenza. */
export function FlowBar({ p }: { p: Payslip }) {
  const b = breakdown(p);
  const parts = [
    { k: 'Netto incassato', v: Math.max(b.received, 0), c: 'var(--accent)' },
    { k: 'Contributi INPS', v: b.contrib, c: '#5fa8d3' },
    { k: 'IRPEF', v: b.irpef, c: '#f2a65a' },
    { k: 'Altre trattenute', v: b.other, c: '#7a857c' },
  ].filter((x) => x.v > 0);
  const total = parts.reduce((s, x) => s + x.v, 0) || 1;
  return (
    <div key={p.month}>
      <div className="flex h-14 w-full gap-1 overflow-hidden rounded-xl" role="img" aria-label={parts.map((x) => `${x.k} ${money(x.v)}`).join(', ')}>
        {parts.map((x, i) => (
          <motion.div key={x.k} className="h-full origin-left rounded-md" style={{ width: `${(x.v / total) * 100}%`, background: x.c }}
            initial={{ scaleX: 0, opacity: 0.4 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.8, ease: [0.16, 1, 0.3, 1] }} />
        ))}
      </div>
      <ul className="mt-5 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
        {parts.map((x) => (
          <li key={x.k} className="flex items-start gap-2.5">
            <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: x.c }} aria-hidden />
            <span><span className="block text-sm text-muted">{x.k}</span><span className="num font-medium">{money(x.v)}</span><span className="num ml-2 text-sm text-muted">{Math.round((x.v / total) * 100)}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
