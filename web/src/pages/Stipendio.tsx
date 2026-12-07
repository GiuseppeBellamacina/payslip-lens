import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Panel, PageHead, axisProps, tooltipStyle } from '../components/ui';
import { dec, money, monthLong, monthShort } from '../lib/format';
import { breakdown, monthAxis } from '../lib/series';
import type { Data } from '../lib/types';

const Row = ({ k, v }: { k: string; v: string }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0"><dt className="text-muted">{k}</dt><dd className="num font-medium">{v}</dd></div>
);

export function Stipendio({ data, month }: { data: Data; month: string }) {
  const p = data.payslips.find((x) => x.month === month)!;
  const bars = monthAxis(data.payslips).map(({ month: m, p: s }) => {
    const b = s ? breakdown(s) : null;
    return { label: monthShort(m), Netto: b?.net ?? null, Contributi: b?.contrib ?? null, IRPEF: b?.irpef ?? null, Altre: b?.other ?? null };
  });
  return (
    <>
      <PageHead title="Stipendio" sub={`Com'è composto lo stipendio di ${monthLong(month)} e come si è mosso nel tempo.`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Retribuzione">
          <dl>
            <Row k="Retribuzione base" v={money(p.base)} /><Row k="Indennità di contingenza" v={money(p.contingency)} />
            <Row k="Retribuzione oraria" v={money(p.hourly)} /><Row k="Retribuzione mensile" v={money(p.monthly)} />
            <Row k="Part-time" v={p.part_time_pct !== null ? `${dec(p.part_time_pct, 0)}%` : '—'} />
            <Row k="Ore lavorate" v={dec(p.hours_worked)} /><Row k="Giorni lavorati" v={dec(p.days_worked, 0)} />
          </dl>
        </Panel>
        <Panel title="Contributi e imposte">
          <dl>
            <Row k="Imponibile previdenziale" v={money(p.inps_taxable)} /><Row k="Contributi" v={money(p.contributions_total)} />
            <Row k="Imponibile fiscale" v={money(p.taxable)} /><Row k="IRPEF lorda" v={money(p.irpef_gross)} />
            <Row k="Detrazioni lavoro dipendente" v={money(p.employee_deduction)} /><Row k="IRPEF netta" v={money(p.irpef_net)} />
            <Row k="Base TFR del mese" v={money(p.tfr_base)} />
          </dl>
        </Panel>
      </div>
      <Panel className="mt-4" title="Come si divide il lordo, mese per mese">
        <div className="h-[320px]" role="img" aria-label="Netto, contributi, IRPEF e altre trattenute per mese">
          <ResponsiveContainer>
            <BarChart data={bars} margin={{ left: -12, right: 8 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
              <YAxis {...axisProps} domain={[0, 'auto']} tickFormatter={(v: number) => `${v}€`} width={56} />
              <Tooltip {...tooltipStyle} formatter={(v) => money(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 13, color: 'var(--muted)' }} />
              <Bar dataKey="Netto" stackId="a" fill="var(--accent)" animationDuration={1200} />
              <Bar dataKey="Contributi" stackId="a" fill="#5fa8d3" animationDuration={1200} />
              <Bar dataKey="IRPEF" stackId="a" fill="#f2a65a" animationDuration={1200} />
              <Bar dataKey="Altre" stackId="a" fill="#7a857c" radius={[4, 4, 0, 0]} animationDuration={1200} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}
