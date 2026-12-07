import { MotionConfig } from 'motion/react';
import { useEffect, useState } from 'react';
import { PAGES, Shell, type PageId } from './components/Shell';
import { useData } from './lib/useData';
import { Cambiamenti } from './pages/Cambiamenti';
import { Ferie } from './pages/Ferie';
import { Mesi } from './pages/Mesi';
import { Panoramica } from './pages/Panoramica';
import { Stipendio } from './pages/Stipendio';
import { Voci } from './pages/Voci';

const pageFromHash = (): PageId => (PAGES.find((p) => p.id === location.hash.slice(1))?.id ?? 'panoramica');

export default function App() {
  const live = useData();
  const [page, setPage] = useState<PageId>(pageFromHash);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => { const f = () => setPage(pageFromHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);

  const months = live.data?.payslips.map((p) => p.month) ?? [];
  const month = picked && months.includes(picked) ? picked : (months.at(-1) ?? null);

  return (
    <MotionConfig reducedMotion="user">
      <Shell live={live} page={page} months={months} month={month} onMonth={setPicked}>
        {live.error && !live.data ? (
          <p className="card p-6 text-muted">Non riesco a contattare il server ({live.error}). Avvia <code className="font-mono text-ink">npm run dev</code>.</p>
        ) : !live.data ? null : months.length === 0 ? (
          <p className="card p-6 text-muted">Nessun cedolino importato: metti i PDF nella cartella indicata in PAYSLIP_DIR.</p>
        ) : !month ? null : page === 'panoramica' ? (
          <Panoramica data={live.data} month={month} />
        ) : page === 'stipendio' ? (
          <Stipendio data={live.data} month={month} />
        ) : page === 'ferie' ? (
          <Ferie data={live.data} month={month} />
        ) : page === 'cambiamenti' ? (
          <Cambiamenti data={live.data} />
        ) : page === 'voci' ? (
          <Voci data={live.data} month={month} />
        ) : (
          <Mesi data={live.data} onMonth={setPicked} />
        )}
      </Shell>
    </MotionConfig>
  );
}
