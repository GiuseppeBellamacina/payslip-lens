import { motion } from 'motion/react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts';
import { Help, PageHead, Panel, PdfLink, axisProps, tooltipStyle } from '../components/ui';
import { G } from '../lib/glossary';
import { dec, monthLong, monthShort } from '../lib/format';
import { monthAxis } from '../lib/series';
import type { Data, Payslip } from '../lib/types';

type Kind = 'vac' | 'rol' | 'exh';
const KINDS: { id: Kind; label: string; color: string; help: string }[] = [
  { id: 'vac', label: 'Ferie', color: 'var(--accent)', help: G.ferie },
  { id: 'rol', label: 'Permessi ROL', color: '#5fa8d3', help: G.rol },
  { id: 'exh', label: 'Ex festività', color: '#f2a65a', help: G.exh },
];
const get = (p: Payslip, k: Kind) => ({ prev: p[`${k}_prev`], accrued: p[`${k}_accrued`], used: p[`${k}_used`], balance: p[`${k}_balance`] });

function Ring({ value, max, color }: { value: number; max: number; color: string }) {
  const r = 44, c = 2 * Math.PI * r;
  const frac = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  return (
    <svg viewBox="0 0 110 110" className="size-28 -rotate-90" aria-hidden>
      <circle cx="55" cy="55" r={r} fill="none" stroke="var(--line)" strokeWidth="9" />
      <motion.circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" strokeDasharray={c}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - frac) }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
    </svg>
  );
}

export function Ferie({ data, month }: { data: Data; month: string }) {
  const p = data.payslips.find((x) => x.month === month)!;
  const series = monthAxis(data.payslips).map(({ month: m, p: s }) => ({ label: monthShort(m), Ferie: s?.vac_balance ?? null, 'Permessi ROL': s?.rol_balance ?? null, 'Ex festività': s?.exh_balance ?? null }));
  return (
    <>
      <PageHead title="Ferie e permessi" sub={`Saldi in ore a ${monthLong(month)}. Un saldo negativo significa permessi usati in anticipo.`} help={G.saldo} action={<PdfLink month={month} enabled={data.meta.pdf} />} />
      <div className="grid gap-4 md:grid-cols-3">
        {KINDS.map((k) => {
          const v = get(p, k.id);
          const pool = (v.prev ?? 0) + (v.accrued ?? 0);
          return (
            <div key={k.id} className="card lift p-5">
              <h2 className="flex items-center gap-1.5 text-base font-semibold">{k.label}<Help text={k.help} /></h2>
              <div className="relative mt-4 grid place-items-center">
                <Ring value={v.balance ?? 0} max={pool} color={k.color} />
                <div className="absolute text-center"><div className="num text-xl font-semibold">{dec(v.balance)}</div><div className="text-xs text-muted">ore residue</div></div>
              </div>
              <dl className="mt-4 space-y-1.5 text-sm">
                {([['Anni precedenti', v.prev], ['Maturate nell\'anno', v.accrued], ['Godute', v.used]] as const).map(([l, x]) => (
                  <div key={l} className="flex justify-between"><dt className="text-muted">{l}</dt><dd className="num">{dec(x)}</dd></div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
      <Panel className="mt-4" title="Saldo nel tempo" hint="ore residue a fine mese" help={G.saldo}>
        <div className="h-[300px]" role="img" aria-label="Saldo di ferie e permessi mese per mese">
          <ResponsiveContainer>
            <LineChart data={series} margin={{ left: 4, right: 8 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
              <YAxis {...axisProps} width={48} />
              <Tooltip {...tooltipStyle} formatter={(v) => `${dec(Number(v))} h`} />
              <Legend wrapperStyle={{ fontSize: 13, color: 'var(--muted)' }} />
              {KINDS.map((k) => <Line key={k.id} dataKey={k.label === 'Ferie' ? 'Ferie' : k.label} stroke={k.color} strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} animationDuration={1400} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}
