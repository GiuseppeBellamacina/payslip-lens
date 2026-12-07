import { BarChart3, CalendarDays, GitCompareArrows, ListTree, Moon, Sun, Table2, Wallet } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { monthShort } from '../lib/format';
import type { Live } from '../lib/useData';

export const PAGES = [
  { id: 'panoramica', label: 'Panoramica', icon: BarChart3 },
  { id: 'stipendio', label: 'Stipendio', icon: Wallet },
  { id: 'ferie', label: 'Ferie e permessi', icon: CalendarDays },
  { id: 'cambiamenti', label: 'Cambiamenti', icon: GitCompareArrows },
  { id: 'voci', label: 'Voci', icon: ListTree },
  { id: 'mesi', label: 'Mesi', icon: Table2 },
] as const;
export type PageId = (typeof PAGES)[number]['id'];

function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'dark');
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-anim'); root.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch { /* ignore */ }
    const t = window.setTimeout(() => root.classList.remove('theme-anim'), 450);
    return () => window.clearTimeout(t);
  }, [theme]);
  const light = theme === 'light';
  return (
    <button type="button" className="btn" onClick={() => setTheme(light ? 'dark' : 'light')} aria-label={light ? 'Passa al tema scuro' : 'Passa al tema chiaro'}>
      {light ? <Moon size={16} /> : <Sun size={16} />}<span className="hidden sm:inline">{light ? 'Scuro' : 'Chiaro'}</span>
    </button>
  );
}

function SyncBadge({ live }: { live: Live }) {
  const t = live.lastSync?.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="flex items-center gap-2 text-sm text-muted" role="status" aria-live="polite">
      <span className="live-dot" aria-hidden />
      <span>{live.justSynced ? 'Nuovo cedolino importato' : live.error ? 'Server non raggiungibile' : `Aggiornato alle ${t ?? '…'}`}</span>
    </div>
  );
}

export function Shell({ live, page, months, month, onMonth, children }: {
  live: Live; page: PageId; months: string[]; month: string | null; onMonth: (m: string) => void; children: ReactNode;
}) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <motion.div className="progress" style={{ scaleX }} aria-hidden />
      <a href="#main" className="skip btn btn-primary">Vai al contenuto</a>
      <aside className="border-b border-line p-4 lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:p-5">
        <div className="mb-3 flex items-center justify-between lg:mb-8">
          <a href="#panoramica" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="grid size-8 place-items-center rounded-lg bg-accent text-[color:var(--accent-ink)]"><BarChart3 size={17} strokeWidth={2.6} /></span>
            Payslip Lens
          </a>
          <div className="lg:hidden"><ThemeToggle /></div>
        </div>
        <nav aria-label="Sezioni" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:flex-col lg:overflow-visible">
          {PAGES.map(({ id, label, icon: Icon }) => (
            <a key={id} href={`#${id}`} data-nav={id} className="navlink shrink-0" aria-current={page === id ? 'page' : undefined}>
              {page === id && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-0 rounded-xl bg-[color:var(--surface-2)] ring-1 ring-[color:var(--line-strong)]" transition={{ type: 'spring', stiffness: 460, damping: 36 }} />}
              <Icon size={17} className="nav-ic relative" /><span className="relative">{label}</span>
            </a>
          ))}
        </nav>
        <div className="mt-auto hidden pt-8 lg:absolute lg:bottom-5 lg:left-5 lg:block"><ThemeToggle /></div>
      </aside>

      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-8">
          <SyncBadge live={live} />
          {months.length > 0 && (
            <div role="group" aria-label="Mese" className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1">
              {months.map((m) => (
                <button type="button" key={m} onClick={() => onMonth(m)} aria-pressed={m === month} className="btn relative shrink-0 !min-h-9 !px-3 text-sm">
                  {m === month && <motion.span layoutId="month-pill" className="absolute inset-0 rounded-full bg-[color:var(--accent-soft)] ring-1 ring-[color:var(--accent)]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                  <span className="relative">{monthShort(m)}</span>
                </button>
              ))}
            </div>
          )}
        </header>
        <main id="main" className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-8 sm:py-12">{children}</main>
      </div>
    </div>
  );
}
