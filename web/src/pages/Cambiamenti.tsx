import { motion } from 'motion/react';
import { ArrowRight, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import { PageHead, rise } from '../components/ui';
import { G } from '../lib/glossary';
import { dec, monthLong } from '../lib/format';
import type { ChangeEvent, Data } from '../lib/types';

const MONEY = new Set(['base', 'contingency', 'third_element', 'edr', 'hourly']);
export const fmt = (e: ChangeEvent, v: string | null) => (v === null ? '—' : MONEY.has(e.field) ? `${dec(Number(v))} €` : e.field === 'part_time_pct' ? `${v}%` : v);

export function Cambiamenti({ data }: { data: Data }) {
  const byMonth = Object.entries(Object.groupBy(data.changes, (c) => c.month)).sort(([a], [b]) => b.localeCompare(a));
  return (
    <>
      <PageHead title="Cosa è cambiato" sub="Differenze tra un cedolino e il precedente: contratto, retribuzione e voci in busta." help={G.cambiamenti} />
      {byMonth.length === 0 ? <p className="card p-6 text-muted">Servono almeno due cedolini per confrontare i mesi.</p> : (
        <ol className="relative space-y-8 border-l border-line pl-6">
          {byMonth.map(([m, evs], gi) => (
            <motion.li key={m} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }} variants={rise} transition={{ delay: Math.min(gi, 3) * 0.05 }} className="relative">
              <span className="absolute -left-[31px] top-1.5 size-2.5 rounded-full bg-accent ring-4 ring-[color:var(--bg)]" aria-hidden />
              <h2 className="mb-3 font-semibold capitalize">{monthLong(m)}</h2>
              <ul className="grid gap-2 md:grid-cols-2">
                {evs!.filter((e) => e.kind === 'field_changed').map((e, i) => (
                  <li key={i} className="card lift flex items-start gap-3 p-4 text-sm">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-[color:var(--accent-soft)] text-accent"><SlidersHorizontal size={15} /></span>
                    <span>
                      <span className="block font-medium">{e.label}</span>
                      <span className="num mt-0.5 flex flex-wrap items-center gap-1.5 text-muted">{fmt(e, e.from)} <ArrowRight size={13} /> <b className="font-medium text-ink">{fmt(e, e.to)}</b></span>
                    </span>
                  </li>
                ))}
              </ul>
              {evs!.some((e) => e.kind !== 'field_changed') && (
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  {evs!.filter((e) => e.kind !== 'field_changed').map((e, i) => (
                    <span key={i} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 ${e.kind === 'item_added' ? 'border-[color:var(--accent)]/40 text-pos' : 'border-line text-muted'}`}>
                      {e.kind === 'item_added' ? <Plus size={12} /> : <Minus size={12} />}{e.label}
                    </span>
                  ))}
                </div>
              )}
            </motion.li>
          ))}
        </ol>
      )}
    </>
  );
}
