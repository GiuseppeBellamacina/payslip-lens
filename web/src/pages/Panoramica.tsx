import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CountUp } from '../components/CountUp';
import { dec, money, monthLong, monthName } from '../lib/format';
import type { Data } from '../lib/types';

const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } } };

export function Panoramica({ data, month }: { data: Data; month: string }) {
  const rows = data.payslips;
  const i = rows.findIndex((p) => p.month === month);
  const cur = rows[i];
  const prev = i > 0 ? rows[i - 1] : null;
  const delta = cur && prev && cur.net !== null && prev.net !== null ? cur.net - prev.net : null;
  const total = rows.reduce((s, p) => s + (p.net ?? 0), 0);
  const avg = rows.length ? total / rows.length : 0;
  const gross = rows.reduce((s, p) => s + (p.gross ?? 0), 0);
  const last = rows.at(-1);

  const kpis = [
    { k: 'Netto ricevuto', v: money(total), s: `${rows.length} cedolini` },
    { k: 'Lordo totale', v: money(gross), s: `Trattenute ${money(rows.reduce((s, p) => s + (p.deductions ?? 0), 0))}` },
    { k: 'Netto medio al mese', v: money(avg), s: data.meta.missing.length ? `${data.meta.missing.length} mesi senza cedolino` : 'Nessun mese mancante' },
    { k: 'Ferie residue', v: `${dec(last?.vac_balance)} h`, s: `Permessi ROL ${dec(last?.rol_balance)} h` },
  ];

  return (
    <motion.div initial="hidden" animate="show" transition={{ staggerChildren: 0.09 }} data-enter>
      <section className="relative overflow-hidden rounded-[28px] border border-line p-6 sm:p-10" aria-labelledby="hero-h">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full opacity-60 blur-3xl" style={{ background: 'radial-gradient(closest-side, var(--accent-soft), transparent)' }} />
        <motion.p variants={rise} className="text-sm text-muted">Netto di {monthLong(month)}</motion.p>
        <motion.h1 variants={rise} id="hero-h" className="mt-2 text-[clamp(3rem,9vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
          <CountUp value={cur?.net ?? 0} format={money} />
        </motion.h1>
        <motion.div variants={rise} className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <span className="num text-muted">Lordo <b className="font-medium text-ink">{money(cur?.gross)}</b></span>
          <span className="num text-muted">Trattenute <b className="font-medium text-ink">{money(cur?.deductions)}</b></span>
          {delta !== null && prev && (
            <span className={`num inline-flex items-center gap-1 rounded-full px-3 py-1 ${delta >= 0 ? 'bg-[color:var(--accent-soft)] text-pos' : 'bg-[color:rgb(255_139_122/0.12)] text-neg'}`}>
              {delta >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{money(Math.abs(delta))} su {monthName(prev.month)}
            </span>
          )}
        </motion.div>
      </section>

      <motion.div variants={rise} className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((x) => (
          <div key={x.k} className="card lift p-5">
            <p className="text-sm text-muted">{x.k}</p>
            <p className="num mt-3 text-2xl font-semibold tracking-tight">{x.v}</p>
            <p className="mt-1 text-sm text-muted">{x.s}</p>
          </div>
        ))}
      </motion.div>
    </motion.div>
  );
}
