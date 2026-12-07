import { AlertTriangle } from 'lucide-react';
import { PageHead, PdfLink } from '../components/ui';
import { G } from '../lib/glossary';
import { dec, money, monthLong } from '../lib/format';
import { monthAxis } from '../lib/series';
import type { Data } from '../lib/types';

export function Mesi({ data, onMonth }: { data: Data; onMonth: (m: string) => void }) {
  const axis = monthAxis(data.payslips).reverse();
  return (
    <>
      <PageHead title="Tutti i mesi" sub="Un cedolino per riga. I mesi senza PDF compaiono come buchi." help={G.mesi} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="text-muted"><tr className="border-b border-line">
            <th className="p-3 font-medium">Mese</th><th className="p-3 text-right font-medium">Part-time</th><th className="p-3 text-right font-medium">Ore</th>
            <th className="p-3 text-right font-medium">Lordo</th><th className="p-3 text-right font-medium">Trattenute</th><th className="p-3 text-right font-medium">In busta</th><th className="p-3 text-right font-medium">Anticipo</th><th className="p-3 text-right font-medium">Incassato</th><th className="p-3 text-right font-medium"><span className="sr-only">PDF</span></th>
          </tr></thead>
          <tbody>
            {axis.map(({ month, p }) => p ? (
              <tr key={month} className="rowfx border-b border-line">
                <td className="p-3"><a href="#panoramica" onClick={() => onMonth(month)} className="ulink font-medium capitalize">{monthLong(month)}</a>
                  {p.warnings.length > 0 && <AlertTriangle size={14} className="ml-2 inline text-warn" aria-label="Anomalie nel parsing" />}</td>
                <td className="num p-3 text-right text-muted">{p.part_time_pct !== null ? `${dec(p.part_time_pct, 0)}%` : '—'}</td>
                <td className="num p-3 text-right text-muted">{dec(p.hours_worked)}</td>
                <td className="num p-3 text-right">{money(p.gross)}</td>
                <td className="num p-3 text-right text-muted">{money((p.deductions ?? 0) - p.advance)}</td>
                <td className="num p-3 text-right">{money(p.net)}</td>
                <td className="num p-3 text-right text-muted">{p.advance ? money(p.advance) : '—'}</td>
                <td className="num p-3 text-right font-semibold">{money((p.net ?? 0) + p.advance)}</td>
                <td className="p-3 text-right"><PdfLink month={month} enabled={data.meta.pdf} /></td>
              </tr>
            ) : (
              <tr key={month} className="border-b border-line text-muted"><td className="p-3 capitalize" colSpan={9}>{monthLong(month)} — nessun cedolino</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
