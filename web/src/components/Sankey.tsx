import { motion } from 'motion/react';
import { dec, money } from '../lib/format';
import { breakdown } from '../lib/series';
import type { Payslip } from '../lib/types';

const W = 900, H = 250, TOP = 16, GAP = 6, SLOT = 46, LX = 150, RX = 640, BAR = 14;

/** Flusso dal lordo alle sue destinazioni: nastri curvi di spessore proporzionale all'importo. */
export function Sankey({ p }: { p: Payslip }) {
  const b = breakdown(p);
  const parts = [
    { k: 'Netto incassato', v: b.received, c: 'var(--accent)' },
    { k: 'Contributi INPS', v: b.contrib, c: '#5fa8d3' },
    { k: 'IRPEF', v: b.irpef, c: '#f2a65a' },
    { k: 'Altre trattenute', v: b.other, c: '#7a857c' },
  ].filter((x) => x.v > 0.005);
  const total = parts.reduce((s, x) => s + x.v, 0);
  if (total <= 0) return <p className="py-10 text-center text-sm text-muted">In questo mese non c&apos;è un lordo da scomporre.</p>;

  const k = H / total;
  let y = TOP;
  let ly = TOP;
  // A destra ogni nodo ha una fascia alta almeno SLOT, così le etichette dei nodi piccoli non si sovrappongono.
  const nodes = parts.map((x) => { const h = Math.max(x.v * k, 4); const slot = Math.max(h, SLOT); const n = { ...x, y: y + (slot - h) / 2, h, ly, cy: y + slot / 2 }; y += slot + GAP; ly += h; return n; });
  const mid = (RX - LX - BAR) / 2;
  return (
    <svg viewBox={`0 0 ${W} ${y - GAP + TOP}`} className="h-auto w-full" role="img" aria-label={`Dal lordo di ${money(b.gross)}: ${parts.map((x) => `${x.k} ${money(x.v)}`).join(', ')}`}>
      <defs>
        <clipPath id="sk-reveal"><motion.rect x={0} y={0} height={H + 2 * TOP + 40} initial={{ width: 0 }} animate={{ width: W }} transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }} /></clipPath>
        {nodes.map((n, i) => (
          <linearGradient key={n.k} id={`sk-g${i}`} x1="0" x2="1"><stop offset="0" stopColor={n.c} stopOpacity="0.55" /><stop offset="1" stopColor={n.c} stopOpacity="0.22" /></linearGradient>
        ))}
      </defs>
      <g clipPath="url(#sk-reveal)">
        {nodes.map((n, i) => {
          const x0 = LX + BAR, x1 = RX;
          const d = `M${x0},${n.ly} C${x0 + mid},${n.ly} ${x1 - mid},${n.y} ${x1},${n.y} L${x1},${n.y + n.h} C${x1 - mid},${n.y + n.h} ${x0 + mid},${n.ly + n.h} ${x0},${n.ly + n.h} Z`;
          return <path key={n.k} d={d} fill={`url(#sk-g${i})`} className="transition-opacity duration-200 hover:opacity-80" />;
        })}
        {nodes.map((n) => <rect key={n.k} x={LX} y={n.ly} width={BAR} height={n.h} rx={3} fill={n.c} />)}
        {nodes.map((n) => <rect key={`${n.k}r`} x={RX} y={n.y} width={BAR} height={n.h} rx={3} fill={n.c} />)}
      </g>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.6 }} fontSize="15">
        <text x={LX - 14} y={TOP + 14} textAnchor="end" fill="var(--muted)">Lordo</text>
        <text x={LX - 14} y={TOP + 38} textAnchor="end" fill="var(--ink)" fontWeight="600" fontSize="19" className="num">{money(b.gross)}</text>
        {nodes.map((n) => {
          const cy = n.cy;
          return (
            <g key={n.k}>
              <text x={RX + BAR + 14} y={cy - 4} fill="var(--muted)">{n.k}</text>
              <text x={RX + BAR + 14} y={cy + 18} fill="var(--ink)" fontWeight="600" className="num">{money(n.v)}<tspan fill="var(--muted)" fontWeight="400" dx="8">{dec((n.v / total) * 100, 1)}%</tspan></text>
            </g>
          );
        })}
      </motion.g>
    </svg>
  );
}
