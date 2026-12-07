import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { money, monthShort } from '../lib/format';
import { monthAxis } from '../lib/series';
import type { Payslip } from '../lib/types';
import { axisProps, tooltipStyle } from './ui';

/** Lordo e netto per mese; i mesi mancanti restano come buchi. */
export function TrendChart({ rows }: { rows: Payslip[] }) {
  const data = monthAxis(rows).map(({ month, p }) => ({ month, label: monthShort(month), gross: p?.gross ?? null, net: p?.net ?? null }));
  return (
    <div className="h-[300px] w-full" role="img" aria-label="Andamento di lordo e netto mese per mese">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ left: -12, right: 8, top: 8 }}>
          <defs>
            <linearGradient id="gNet" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--accent)" stopOpacity={0} /></linearGradient>
          </defs>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={18} />
          <YAxis {...axisProps} domain={[(m: number) => Math.min(0, Math.floor(m)), 'auto']} tickFormatter={(v: number) => `${v}€`} width={56} />
          <Tooltip {...tooltipStyle} formatter={(v) => money(Number(v))} />
          <Area type="monotone" dataKey="gross" name="Lordo" stroke="var(--muted)" strokeDasharray="4 4" strokeWidth={1.5} fill="none" connectNulls={false} animationDuration={1400} />
          <Area type="monotone" dataKey="net" name="Netto" stroke="var(--accent)" strokeWidth={2.5} fill="url(#gNet)" connectNulls={false} animationDuration={1600} dot={{ r: 3, fill: 'var(--accent)', strokeWidth: 0 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
