import { motion } from 'motion/react';
import { CircleHelp, FileText } from 'lucide-react';
import { useState, type ReactNode } from 'react';

export const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } } };

/** Icona (?) con spiegazione: si apre al passaggio del mouse, al focus da tastiera e al tocco. */
export function Help({ text, label = 'Cos\'è?' }: { text: string; label?: string }) {
  const [flip, setFlip] = useState(false); // vicino al bordo destro il fumetto si apre verso sinistra
  const check = (e: { currentTarget: HTMLElement }) => setFlip(e.currentTarget.getBoundingClientRect().left + 300 > window.innerWidth);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: i gestori misurano solo la posizione, l'interazione vera è sul <button>
    <span className="group relative inline-flex align-middle" onMouseEnter={check} onFocus={check}>
      <button type="button" aria-label={label} className="grid size-5 place-items-center rounded-full text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--accent)]">
        <CircleHelp size={15} />
      </button>
      <span role="tooltip" className={`pointer-events-none invisible absolute ${flip ? 'right-0' : 'left-0'} top-full z-30 mt-1.5 w-72 max-w-[80vw] translate-y-1 rounded-xl border border-[color:var(--line-strong)] bg-[color:var(--surface-2)] p-3 text-left text-[13px] font-normal leading-snug text-ink opacity-0 shadow-xl transition duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100`}>
        {text}
      </span>
    </span>
  );
}

/** Apre il PDF originale del mese in una nuova scheda (solo se il server ha la cartella dei cedolini). */
export function PdfLink({ month, enabled, className = '' }: { month: string; enabled: boolean; className?: string }) {
  if (!enabled) return null;
  return (
    <a href={`/api/payslips/${month}/pdf`} target="_blank" rel="noreferrer" className={`btn !min-h-9 !px-3 text-sm ${className}`}><FileText size={15} />Cedolino PDF</a>
  );
}

export function PageHead({ title, sub, action, help }: { title: string; sub?: string; action?: ReactNode; help?: string }) {
  return (
    <motion.header initial="hidden" animate="show" variants={rise} className="mb-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{title}{help && <Help text={help} />}</h1>
        {action}
      </div>
      {sub && <p className="mt-2 max-w-[60ch] text-muted">{sub}</p>}
    </motion.header>
  );
}

export function Panel({ title, hint, help, children, className = '' }: { title: string; hint?: string; help?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="flex items-center gap-1.5 text-base font-semibold tracking-tight">{title}{help && <Help text={help} />}</h2>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export const tooltipStyle = {
  contentStyle: { background: 'var(--surface-2)', border: '1px solid var(--line-strong)', borderRadius: 12, color: 'var(--ink)', fontSize: 13 },
  labelStyle: { color: 'var(--muted)' }, itemStyle: { color: 'var(--ink)' }, cursor: { stroke: 'var(--line-strong)', fill: 'var(--accent-soft)' },
} as const;
export const axisProps = { stroke: 'var(--muted)', tickLine: false, axisLine: false, fontSize: 12 } as const;
