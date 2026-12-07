import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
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
  const prevIdx = useRef(0);
  const idx = PAGES.findIndex((p) => p.id === page);
  const dir = idx >= prevIdx.current ? 1 : -1; // le pagine scivolano nel verso in cui ti sposti nel menu
  useEffect(() => { prevIdx.current = idx; window.scrollTo({ top: 0 }); }, [idx]);
  // Alone sotto il puntatore: aggiorna --mx/--my della card sotto il mouse.
  useEffect(() => {
    const f = (e: PointerEvent) => {
      const c = (e.target as HTMLElement | null)?.closest?.('.card') as HTMLElement | null;
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    addEventListener('pointermove', f, { passive: true });
    return () => removeEventListener('pointermove', f);
  }, []);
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
        ) : !month ? null : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={page} initial={{ opacity: 0, x: 28 * dir, filter: 'blur(6px)' }} animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, x: -28 * dir, filter: 'blur(6px)' }} transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}>
              {page === 'panoramica' ? (
          <Panoramica data={live.data} month={month} onMonth={setPicked} />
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
            </motion.div>
          </AnimatePresence>
        )}
      </Shell>
    </MotionConfig>
  );
}
