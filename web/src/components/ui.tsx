import { motion } from 'motion/react';
import type { ReactNode } from 'react';

export const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } } };

export function PageHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <motion.header initial="hidden" animate="show" variants={rise} className="mb-8">
      <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">{title}</h1>
      {sub && <p className="mt-2 max-w-[60ch] text-muted">{sub}</p>}
    </motion.header>
  );
}

export function Panel({ title, hint, children, className = '' }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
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
