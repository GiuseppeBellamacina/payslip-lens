import { motion } from 'motion/react';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, ArrowRight } from 'lucide-react';
import { CountUp } from '../components/CountUp';
import { FlowBar } from '../components/FlowBar';
import { TrendChart } from '../components/TrendChart';
import { fmt } from './Cambiamenti';
import { Help, Panel, PdfLink, rise } from '../components/ui';
import { G } from '../lib/glossary';
import { dec, money, monthLong, monthName } from '../lib/format';
import { breakdown } from '../lib/series';
import type { Data } from '../lib/types';

export function Panoramica({ data, month, onMonth }: { data: Data; month: string; onMonth: (m: string) => void }) {
  const rows = data.payslips;
  const i = rows.findIndex((p) => p.month === month);
  const cur = rows[i];
  const prev = i > 0 ? rows[i - 1] : null;
  const got = (p: (typeof rows)[number]) => breakdown(p).received;
  const delta = cur && prev ? got(cur) - got(prev) : null;
  const curB = cur ? breakdown(cur) : null;
  const sum = (f: (p: (typeof rows)[number]) => number | null) => rows.reduce((s, p) => s + (f(p) ?? 0), 0);
  const last = rows.at(-1);
  const { anomalies } = data.meta;

  const tot = (f: (p: (typeof rows)[number]) => number) => rows.reduce((a, p) => a + f(p), 0);
  const grossTot = sum((p) => p.gross);
  const dedTot = tot((p) => breakdown(p).contrib + breakdown(p).irpef + breakdown(p).other);
  const kpis = [
    { k: 'Incassato in totale', v: money(tot(got)), s: `${rows.length} cedolini`, h: G.incassato },
    { k: 'Lordo totale', v: money(grossTot), s: `Trattenute ${money(dedTot)}`, h: G.gross },
    { k: 'Incassato medio al mese', v: money(tot(got) / rows.length), s: 'Sui mesi con cedolino', h: G.incassato },
    { k: 'Ferie residue', v: `${dec(last?.vac_balance)} h`, s: `Permessi ROL ${dec(last?.rol_balance)} h`, h: G.ferie },
  ];
  const kpis2 = [
    { k: 'Contributi INPS versati', v: money(tot((p) => breakdown(p).contrib)), s: `${dec(grossTot > 0 ? (tot((p) => breakdown(p).contrib) / grossTot) * 100 : 0, 1)}% del lordo`, h: G.contributi },
    { k: 'IRPEF pagata', v: money(tot((p) => breakdown(p).irpef)), s: `Detrazioni ${money(sum((p) => p.employee_deduction))}`, h: G.irpefNetta },
    { k: 'Trattenute sul lordo', v: `${dec(grossTot > 0 ? (dedTot / grossTot) * 100 : 0, 1)}%`, s: 'Contributi + tasse + altro', h: G.taxRate },
    { k: 'Ore lavorate', v: dec(sum((p) => p.hours_worked), 0), s: `Paga oraria ${money(last?.hourly)}`, h: G.hours },
  ];
  const recent = rows.slice(-4).reverse();
  const lastChanges = data.changes.filter((c) => c.kind === 'field_changed').slice(-4).reverse();

  return (
    <motion.div initial="hidden" animate="show" transition={{ staggerChildren: 0.09 }} data-enter className="space-y-4">
      <section className="relative overflow-hidden rounded-[28px] border border-line p-6 sm:p-10" aria-labelledby="hero-h">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-[420px] rounded-full opacity-60 blur-3xl" style={{ background: 'radial-gradient(closest-side, var(--accent-soft), transparent)' }} />
        <motion.p variants={rise} className="text-sm text-muted">Incassato a {monthLong(month)}</motion.p>
        <motion.h1 variants={rise} id="hero-h" className="mt-2 text-[clamp(3rem,9vw,6.5rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
          <CountUp value={curB?.received ?? 0} format={money} />
        </motion.h1>
        <motion.div variants={rise} className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <span className="num text-muted">Lordo <b className="font-medium text-ink">{money(cur?.gross)}</b></span>
          <span className="num text-muted">Trattenute <b className="font-medium text-ink">{money(curB?.deductions)}</b></span>
          <PdfLink month={month} enabled={data.meta.pdf} />
          {delta !== null && prev && (
            <span className={`num inline-flex items-center gap-1 rounded-full px-3 py-1 ${delta >= 0 ? 'bg-[color:var(--accent-soft)] text-pos' : 'bg-[color:rgb(255_139_122/0.12)] text-neg'}`}>
              {delta >= 0 ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}{money(Math.abs(delta))} {delta >= 0 ? 'in più' : 'in meno'} di {monthName(prev.month)}
            </span>
          )}
        </motion.div>
      </section>

      <motion.div variants={rise} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((x) => (
          <div key={x.k} className="card lift p-5">
            <p className="flex items-center gap-1 text-sm text-muted">{x.k}<Help text={x.h} /></p>
            <p className="num mt-3 text-2xl font-semibold tracking-tight">{x.v}</p>
            <p className="mt-1 text-sm text-muted">{x.s}</p>
          </div>
        ))}
      </motion.div>

      <motion.div variants={rise} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis2.map((x) => (
          <div key={x.k} className="card lift p-5">
            <p className="flex items-center gap-1 text-sm text-muted">{x.k}<Help text={x.h} /></p>
            <p className="num mt-3 text-2xl font-semibold tracking-tight">{x.v}</p>
            <p className="mt-1 text-sm text-muted">{x.s}</p>
          </div>
        ))}
      </motion.div>

      {cur && <motion.div variants={rise}><Panel title={`Dove va il lordo di ${monthName(month)}`} hint={`Lordo ${money(cur.gross)}`} help={G.dove}><FlowBar p={cur} /></Panel></motion.div>}
      <motion.div variants={rise}><Panel title="Andamento" hint="Lordo (tratteggio) e netto incassato" help={G.andamento}><TrendChart rows={rows} /></Panel></motion.div>

      <motion.div variants={rise} className="grid gap-4 lg:grid-cols-2">
        <Panel title="Ultimi cedolini" help={G.mesi}>
          <ul className="divide-y divide-[color:var(--line)]">
            {recent.map((p) => (
              <li key={p.month} className="flex items-center justify-between gap-3 py-3">
                <a href="#stipendio" onClick={() => onMonth(p.month)} className="ulink min-w-0 capitalize"><span className="font-medium">{monthLong(p.month)}</span><span className="num block text-sm text-muted">Lordo {money(p.gross)}</span></a>
                <span className="num text-right font-semibold">{money(breakdown(p).received)}</span>
                <PdfLink month={p.month} enabled={data.meta.pdf} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Ultimi cambiamenti" help={G.cambiamenti}>
          {lastChanges.length ? (
            <ul className="divide-y divide-[color:var(--line)]">
              {lastChanges.map((c, k) => (
                <li key={k} className="py-3 text-sm"><span className="block font-medium">{c.label}</span>
                  <span className="num flex flex-wrap items-center gap-1.5 text-muted"><span className="capitalize">{monthName(c.month)}</span> · {fmt(c, c.from)} <ArrowRight size={13} /> <b className="font-medium text-ink">{fmt(c, c.to)}</b></span></li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Nessun cambiamento ancora.</p>}
          <a href="#cambiamenti" className="ulink mt-3 inline-flex items-center gap-1 text-sm text-muted">Vedi tutti <ArrowRight size={13} /></a>
        </Panel>
      </motion.div>

      {anomalies.length > 0 && (
        <motion.div variants={rise}>
          <Panel title="Da controllare">
            <ul className="space-y-2 text-sm">
              {anomalies.map((a) => <li key={a.month + a.warning} className="flex gap-2 text-muted"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-warn" />{monthLong(a.month)}: {a.warning}</li>)}
            </ul>
          </Panel>
        </motion.div>
      )}
    </motion.div>
  );
}
