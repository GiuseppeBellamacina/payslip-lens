import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Help, PageHead, PdfLink } from '../components/ui';
import { CODE_INFO, G } from '../lib/glossary';
import { dec, money, monthLong, monthShort } from '../lib/format';
import type { Data } from '../lib/types';

export function Voci({ data, month }: { data: Data; month: string }) {
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return data.items.filter((i) => (all || i.month === month) && (!n || `${i.code} ${i.description}`.toLowerCase().includes(n)));
  }, [data.items, month, all, q]);
  return (
    <>
      <PageHead title="Voci in busta" sub={all ? 'Tutte le voci di tutti i cedolini.' : `Le voci del cedolino di ${monthLong(month)}.`} help={G.voci} action={<PdfLink month={month} enabled={data.meta.pdf} />} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="card flex min-h-11 flex-1 items-center gap-2 px-3 sm:max-w-sm">
          <Search size={16} className="text-muted" aria-hidden /><span className="sr-only">Cerca una voce</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome o codice" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted" />
        </label>
        <button type="button" className="btn" aria-pressed={all} onClick={() => setAll(!all)}>{all ? 'Solo questo mese' : 'Tutti i mesi'}</button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-muted"><tr className="border-b border-line">
            {all && <th className="p-3 font-medium">Mese</th>}<th className="p-3 font-medium">Cod.</th><th className="p-3 font-medium">Descrizione</th>
            <th className="p-3 text-right font-medium">Ore/qtà</th><th className="p-3 text-right font-medium">Trattenute</th><th className="p-3 text-right font-medium">Competenze</th>
          </tr></thead>
          <tbody>
            {rows.map((i, k) => (
              <tr key={k} className="rowfx border-b border-line last:border-0">
                {all && <td className="num p-3 text-muted">{monthShort(i.month)}</td>}
                <td className="num p-3 text-muted">{i.code}</td>
                <td className="p-3">{i.description}{CODE_INFO[i.code] && <span className="ml-1"><Help text={CODE_INFO[i.code]} /></span>}{i.year ? <span className="num text-muted"> · {i.year}</span> : null}{i.memo ? <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs text-muted">informativa</span> : null}</td>
                <td className="num p-3 text-right text-muted">{i.quantity !== null ? `${dec(i.quantity)} ${i.unit?.toLowerCase() ?? ''}` : ''}</td>
                <td className="num p-3 text-right text-neg">{i.deduction !== null ? money(i.deduction) : ''}</td>
                <td className="num p-3 text-right">{i.earning !== null ? money(i.earning) : ''}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted">Nessuna voce trovata.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
