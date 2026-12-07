const eur = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
export const money = (v: number | null | undefined) => (v === null || v === undefined ? '—' : eur.format(v));
export const dec = (v: number | null | undefined, d = 2) => (v === null || v === undefined ? '—' : v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' }));

const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const monthLong = (m: string) => `${MONTHS[+m.slice(5) - 1]} ${m.slice(0, 4)}`;
export const monthShort = (m: string) => `${MONTHS[+m.slice(5) - 1].slice(0, 3)} ${m.slice(2, 4)}`;
export const monthName = (m: string) => MONTHS[+m.slice(5) - 1];
