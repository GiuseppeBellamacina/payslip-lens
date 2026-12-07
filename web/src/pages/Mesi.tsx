import { AlertTriangle } from 'lucide-react';
import { PageHead } from '../components/ui';
import { dec, money, monthLong } from '../lib/format';
import { monthAxis } from '../lib/series';
import type { Data } from '../lib/types';

export function Mesi({ data, onMonth }: { data: Data; onMonth: (m: string) => void }) {
  const axis = monthAxis(data.payslips).reverse();
  return (
    <>
      <PageHead title="Tutti i mesi" sub="Un cedolino per riga. I mesi senza PDF compaiono come buchi." />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-muted"><tr className="border-b border-line">
            <th className="p-3 font-medium">Mese</th><th className="p-3 text-right font-medium">Part-time</th><th className="p-3 text-right font-medium">Ore</th>
            <th className="p-3 text-right font-medium">Lordo</th><th className="p-3 text-right font-medium">Trattenute</th><th className="p-3 text-right font-medium">Netto</th>
          </tr></thead>
          <tbody>
            {axis.map(({ month, p }) => p ? (
              <tr key={month} className="cursor-pointer border-b border-line transition-colors hover:bg-[color:var(--surface-2)]">
                <td className="p-3"><a href="#panoramica" onClick={() => onMonth(month)} className="font-medium capitalize underline-offset-4 hover:underline">{monthLong(month)}</a>
                  {p.warnings.length > 0 && <AlertTriangle size={14} className="ml-2 inline text-warn" aria-label="Anomalie nel parsing" />}</td>
                <td className="num p-3 text-right text-muted">{p.part_time_pct !== null ? `${dec(p.part_time_pct, 0)}%` : '—'}</td>
                <td className="num p-3 text-right text-muted">{dec(p.hours_worked)}</td>
                <td className="num p-3 text-right">{money(p.gross)}</td>
                <td className="num p-3 text-right text-muted">{money(p.deductions)}</td>
                <td className="num p-3 text-right font-semibold">{money(p.net)}</td>
              </tr>
            ) : (
              <tr key={month} className="border-b border-line text-muted"><td className="p-3 capitalize" colSpan={6}>{monthLong(month)} — nessun cedolino</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
