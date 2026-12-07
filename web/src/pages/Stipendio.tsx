import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Sankey } from '../components/Sankey';
import { Help, PageHead, Panel, PdfLink, axisProps, tooltipStyle } from '../components/ui';
import { CODE_INFO, G } from '../lib/glossary';
import { dec, money, monthLong, monthShort } from '../lib/format';
import { breakdown, monthAxis } from '../lib/series';
import type { Data } from '../lib/types';

const C = { net: 'var(--accent)', adv: '#c9f27a', inps: '#5fa8d3', irpef: '#f2a65a', other: '#7a857c' };
const pct = (v: number, t: number) => (t > 0 ? `${dec((v / t) * 100, 1)}%` : '—');

const Row = ({ k, v, help }: { k: string; v: string; help?: string }) => (
  <div className="flex items-baseline justify-between gap-4 border-b border-line py-2.5 last:border-0">
    <dt className="flex items-center gap-1 text-muted">{k}{help && <Help text={help} />}</dt><dd className="num font-medium">{v}</dd>
  </div>
);
const Stat = ({ k, v, s, help }: { k: string; v: string; s?: string; help: string }) => (
  <div className="card lift p-5"><p className="flex items-center gap-1 text-sm text-muted">{k}<Help text={help} /></p><p className="num mt-3 text-2xl font-semibold tracking-tight">{v}</p>{s && <p className="mt-1 text-sm text-muted">{s}</p>}</div>
);

export function Stipendio({ data, month }: { data: Data; month: string }) {
  const p = data.payslips.find((x) => x.month === month)!;
  const b = breakdown(p);
  const items = data.items.filter((i) => i.month === month && !i.memo);
  const earnings = items.filter((i) => (i.earning ?? 0) > 0).sort((a, z) => (z.earning ?? 0) - (a.earning ?? 0));
  const otherItems = items.filter((i) => (i.deduction ?? 0) > 0 && !/^acconto mensilit/i.test(i.description));
  const contribs = data.contributions.filter((c) => c.month === month && (c.amount ?? 0) > 0);
  const maxEarn = earnings[0]?.earning ?? 1;

  const axis = monthAxis(data.payslips);
  const bars = axis.map(({ month: m, p: s }) => {
    const x = s ? breakdown(s) : null;
    return { label: monthShort(m), 'Netto incassato': x ? Math.max(x.received, 0) : null, Contributi: x?.contrib ?? null, IRPEF: x?.irpef ?? null, Altre: x?.other ?? null };
  });
  const rate = axis.map(({ month: m, p: s }) => {
    const x = s ? breakdown(s) : null;
    return { label: monthShort(m), 'Trattenute / lordo': x && x.gross > 0 ? +(((x.contrib + x.irpef + x.other) / x.gross) * 100).toFixed(1) : null };
  });

  return (
    <>
      <PageHead title="Stipendio" sub={`Com'è composto lo stipendio di ${monthLong(month)} e come si è mosso nel tempo.`} action={<PdfLink month={month} enabled={data.meta.pdf} />} />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat k="Incassato nel mese" v={money(b.received)} s={b.advance ? `${money(b.net)} in busta + ${money(b.advance)} di anticipo` : 'Tutto in busta'} help={G.received} />
        <Stat k="Lordo" v={money(b.gross)} s={`Netto ${pct(b.received, b.gross)} del lordo`} help={G.gross} />
        <Stat k="Trattenute sul lordo" v={pct(b.contrib + b.irpef + b.other, b.gross)} s={money(b.contrib + b.irpef + b.other)} help={G.taxRate} />
        <Stat k="Paga oraria" v={money(p.hourly)} s={`${dec(p.hours_worked)} ore lavorate`} help={G.hourly} />
      </div>

      <Panel title="Dove va il lordo" hint={monthLong(month)} help={G.waterfall}>
        <Sankey p={p} />
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Cosa compone il lordo" help={G.composition}>
          <ul className="space-y-3">
            {earnings.map((i) => (
              <li key={i.code + i.description}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="flex items-center gap-1">{i.description}{CODE_INFO[i.code] && <Help text={CODE_INFO[i.code]} />}</span>
                  <span className="num font-medium">{money(i.earning)}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[color:var(--line)]"><div className="h-full rounded-full bg-accent" style={{ width: `${((i.earning ?? 0) / maxEarn) * 100}%` }} /></div>
              </li>
            ))}
            {!earnings.length && <li className="text-sm text-muted">Nessuna competenza in questo mese.</li>}
          </ul>
        </Panel>

        <Panel title="Contributi trattenuti" hint={money(b.contrib)} help={G.contribDetail}>
          <div className="grid items-center gap-4 sm:grid-cols-[160px_1fr]">
            <div className="h-[160px]" role="img" aria-label="Ripartizione dei contributi">
              <ResponsiveContainer>
                <PieChart><Pie data={contribs} dataKey="amount" nameKey="description" innerRadius={48} outerRadius={74} paddingAngle={3} stroke="none" animationDuration={1200}>
                  {contribs.map((c, i) => <Cell key={c.description} fill={[C.inps, '#8cc4e6', '#3d7ea6'][i % 3]} />)}
                </Pie><Tooltip {...tooltipStyle} formatter={(v) => money(Number(v))} /></PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2.5 text-sm">
              {contribs.map((c, i) => (
                <li key={c.description} className="flex items-start gap-2.5">
                  <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: [C.inps, '#8cc4e6', '#3d7ea6'][i % 3] }} aria-hidden />
                  <span className="min-w-0 flex-1"><span className="block text-muted">{c.description}</span><span className="num text-xs text-muted">aliquota {dec(c.rate, 3)}%</span></span>
                  <span className="num font-medium">{money(c.amount)}</span>
                </li>
              ))}
              {!contribs.length && <li className="text-muted">Nessun contributo in questo mese.</li>}
            </ul>
          </div>
        </Panel>
      </div>

      <Panel className="mt-4" title="Le altre trattenute" hint={money(b.other)} help={G.otherDed}>
        {otherItems.length ? (
          <ul className="divide-y divide-[color:var(--line)]">
            {otherItems.map((i) => (
              <li key={i.code + i.description} className="flex items-start justify-between gap-4 py-3">
                <span><span className="block font-medium">{i.description}</span><span className="block text-sm text-muted">{CODE_INFO[i.code] ?? 'Trattenuta riportata nel cedolino.'}</span></span>
                <span className="num shrink-0 font-medium">{money(i.deduction)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">In questo mese non ci sono altre trattenute oltre a contributi e IRPEF.</p>}
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Retribuzione" help={G.retribuzione}>
          <dl>
            <Row k="Retribuzione base" v={money(p.base)} help={G.base} /><Row k="Indennità di contingenza" v={money(p.contingency)} help={G.contingenza} />
            <Row k="Retribuzione oraria" v={money(p.hourly)} help={G.hourly} /><Row k="Retribuzione mensile" v={money(p.monthly)} help={G.monthly} />
            <Row k="Part-time" v={p.part_time_pct !== null ? `${dec(p.part_time_pct, 0)}%` : '—'} help={G.parttime} />
            <Row k="Ore lavorate" v={dec(p.hours_worked)} help={G.hours} /><Row k="Giorni lavorati" v={dec(p.days_worked, 0)} help={G.days} />
            <Row k="Anticipo già incassato" v={money(p.advance)} help={G.advance} />
          </dl>
        </Panel>
        <Panel title="Contributi e imposte" help={G.contributi}>
          <dl>
            <Row k="Imponibile previdenziale" v={money(p.inps_taxable)} help={G.inpsTaxable} /><Row k="Contributi" v={money(p.contributions_total)} help={G.contributi} />
            <Row k="Imponibile fiscale" v={money(p.taxable)} help={G.taxable} /><Row k="IRPEF lorda" v={money(p.irpef_gross)} help={G.irpefLorda} />
            <Row k="Detrazioni lavoro dipendente" v={money(p.employee_deduction)} help={G.detrazioni} /><Row k="IRPEF netta" v={money(p.irpef_net ?? 0)} help={G.irpefNetta} />
            <Row k="Base TFR del mese" v={money(p.tfr_base)} help={G.tfr} />
          </dl>
        </Panel>
      </div>

      <Panel className="mt-4" title="Come si divide il lordo, mese per mese" hint="netto incassato = in busta + anticipo" help={G.dove}>
        <div className="h-[320px]" role="img" aria-label="Netto, contributi, IRPEF e altre trattenute per mese">
          <ResponsiveContainer>
            <BarChart data={bars} margin={{ left: 4, right: 8 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
              <YAxis {...axisProps} domain={[0, 'auto']} tickFormatter={(v: number) => `${v}€`} width={56} />
              <Tooltip {...tooltipStyle} formatter={(v) => money(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 13, color: 'var(--muted)' }} />
              <Bar dataKey="Netto incassato" stackId="a" fill={C.net} animationDuration={1200} />
              <Bar dataKey="Contributi" stackId="a" fill={C.inps} animationDuration={1200} />
              <Bar dataKey="IRPEF" stackId="a" fill={C.irpef} animationDuration={1200} />
              <Bar dataKey="Altre" stackId="a" fill={C.other} radius={[4, 4, 0, 0]} animationDuration={1200} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel className="mt-4" title="Peso delle trattenute sul lordo" hint="in percentuale" help={G.trend}>
        <div className="h-[220px]" role="img" aria-label="Percentuale di trattenute sul lordo mese per mese">
          <ResponsiveContainer>
            <LineChart data={rate} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" minTickGap={14} />
              <YAxis {...axisProps} domain={[0, 'auto']} tickFormatter={(v: number) => `${v}%`} width={48} />
              <Tooltip {...tooltipStyle} formatter={(v) => `${dec(Number(v), 1)}%`} />
              <Line dataKey="Trattenute / lordo" stroke={C.irpef} strokeWidth={2.5} dot={{ r: 3 }} connectNulls={false} animationDuration={1400} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}
