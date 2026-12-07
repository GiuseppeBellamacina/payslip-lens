import { animate, useReducedMotion } from 'motion/react';
import { useEffect, useRef } from 'react';

/** Numero che scorre fino al valore (una volta per cambio valore). Con reduced-motion salta al valore. */
export function CountUp({ value, format, duration = 1.4 }: { value: number; format: (v: number) => string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const from = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) { el.textContent = format(value); from.current = value; return; }
    const c = animate(from.current, value, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { el.textContent = format(v); } });
    from.current = value;
    return () => c.stop();
  }, [value, reduce, duration, format]);
  return <span ref={ref} className="num">{format(value)}</span>;
}
