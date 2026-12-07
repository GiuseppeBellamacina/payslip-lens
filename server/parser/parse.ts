import type { Item } from './pdf.ts';

export interface LineItem {
  code: string; description: string; unit: string | null; year: number | null;
  quantity: number | null; base: number | null; deduction: number | null; earning: number | null;
  /** Voce informativa (quota TFR, addizionali "dovute"): non entra in competenze/trattenute. */
  memo: boolean;
}
export interface LeaveBucket { prev: number | null; accrued: number | null; used: number | null; balance: number | null }
export interface Contribution { description: string; rate: number | null; taxable: number | null; amount: number | null }
export interface ParsedPayslip {
  month: string; // YYYY-MM
  contract: { level: string | null; partTimePct: number | null; qualification: string | null; contractType: string | null; hiredOn: string | null; endsOn: string | null };
  pay: { base: number | null; contingency: number | null; thirdElement: number | null; edr: number | null; healthAssist: number | null; hourly: number | null; monthly: number | null };
  work: { daysPaid: number | null; daysWorked: number | null; hoursWorked: number | null };
  leave: { vacation: LeaveBucket; rol: LeaveBucket; exHolidays: LeaveBucket };
  items: LineItem[];
  contributions: Contribution[];
  totals: { gross: number | null; deductions: number | null; net: number | null; inpsTaxable: number | null; tfrBase: number | null; contributions: number | null;
    taxable: number | null; irpefGross: number | null; employeeDeduction: number | null; irpefNet: number | null; ytdTaxable: number | null };
  warnings: string[];
}

/** Da incrementare a ogni modifica del parser: i PDF già importati vengono rielaborati. */
export const PARSER_VERSION = 5;
const MONTHS = ['GENNAIO', 'FEBBRAIO', 'MARZO', 'APRILE', 'MAGGIO', 'GIUGNO', 'LUGLIO', 'AGOSTO', 'SETTEMBRE', 'OTTOBRE', 'NOVEMBRE', 'DICEMBRE'];
const isMemo = (code: string, description: string) => code === "83" || /dovut[ao]/i.test(description);
const norm = (s: string) => s.toUpperCase().replace(/[\s.]/g, '');
const cx = (i: Item) => i.x + i.w / 2;

/** "1.234,56" -> 1234.56; "0,33-" -> -0.33; non numerico -> null. */
export function num(s: string | undefined): number | null {
  if (!s || !/^[\d.]+(,\d+)?-?$/.test(s)) return null;
  const v = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  return s.endsWith('-') ? -v : v;
}

type Row = Record<string, string>;

/** Legge una tabella: le intestazioni stanno sulla riga headerY, i valori nella fascia sotto, assegnati all'intestazione con il centro più vicino. */
function table(items: Item[], headerY: number, bandDy: number, group: (x: number) => string = () => ''): Row {
  const headers = items.filter((i) => Math.abs(i.y - headerY) <= 2);
  const out: Row = {};
  // le lettere singole sono etichette verticali del margine (M-E-S-E, A-N-N-O, ...), non valori
  for (const v of items.filter((i) => i.y > headerY + 2 && i.y <= headerY + bandDy && !/^[A-Z]$/.test(i.str)).sort((a, b) => a.y - b.y || a.x - b.x)) {
    const g = group(cx(v));
    const near = headers.filter((h) => group(cx(h)) === g).sort((a, b) => Math.abs(cx(a) - cx(v)) - Math.abs(cx(b) - cx(v)))[0];
    if (!near || Math.abs(cx(near) - cx(v)) > 80) continue;
    const key = g + norm(near.str);
    if (!(key in out)) out[key] = v.str;
  }
  return out;
}

const findY = (items: Item[], label: string, nth = 0) => items.filter((i) => norm(i.str) === norm(label)).sort((a, b) => a.y - b.y)[nth]?.y;
const bucket = (r: Row, g: string): LeaveBucket => ({
  prev: num(r[g + 'RES.ANNIPREC.'.replace(/[\s.]/g, '')]), accrued: num(r[g + 'MATURATI']), used: num(r[g + 'GODUTI']), balance: num(r[g + 'RESIDUITOTALI']),
});

export function parsePayslip(items: Item[]): ParsedPayslip {
  const warnings: string[] = [];
  const need = (label: string, nth = 0) => {
    const y = findY(items, label, nth);
    if (y === undefined) warnings.push(`etichetta mancante: ${label}`);
    return y ?? -1000;
  };

  const m = items.map((i) => i.str.match(new RegExp(`^(${MONTHS.join('|')}) (\\d{4})$`))).find(Boolean);
  if (!m) throw new Error('Mese di retribuzione non trovato: PDF non riconosciuto');
  const month = `${m[2]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}`;

  const c = table(items, need('LIVELLO'), 20);
  const base = table(items, need('RETR.BASE'), 20);
  const g3 = (x: number) => (x < 200 ? 'F' : x < 380 ? 'R' : 'E');
  const lv = table(items, need('MATURATI'), 14, g3);
  const wk = table(items, need('SETT. RETR.'), 14);
  const tot = table(items, need('IMPONIBILE CONTRIBUTIVO'), 20);
  const taxY = need('IMPONIBILE FISCALE', 0);
  const tax = table(items, taxY, 14);
  const ytd = table(items, need('IMPONIBILE FISCALE', 1), 14);
  const fin = table(items, need('TOTALE COMPETENZE'), 20);
  const irpefNet = items.find((i) => i.x < 200 && i.y >= 708 && i.y <= 722 && num(i.str) !== null);

  const lineTop = need('VOCE') + 4;
  const lineBottom = need('IMPONIBILE CONTRIBUTIVO');
  const rows = items.filter((i) => i.y > lineTop && i.y < lineBottom);
  const lineItems: LineItem[] = rows
    .filter((i) => i.x < 50 && /^\d+$/.test(i.str))
    .map((code) => {
      const r = rows.filter((i) => Math.abs(i.y - code.y) <= 3);
      const at = (lo: number, hi: number) => num(r.find((i) => i.x >= lo && i.x < hi)?.str);
      const year = r.find((i) => i.x >= 235 && i.x < 255 && /^\d{4}$/.test(i.str));
      const description = r.find((i) => i.x >= 50 && i.x < 235)?.str ?? '';
      return {
        code: code.str, description, memo: isMemo(code.str, description),
        unit: r.find((i) => i.x >= 255 && i.x < 295)?.str ?? null, year: year ? +year.str : null,
        quantity: at(295, 350), base: at(350, 400), deduction: at(400, 475), earning: at(475, 530),
      };
    });

  const cTop = need('DESCRIZIONE CONTRIBUTO');
  const cRows = items.filter((i) => i.y > cTop + 2 && i.y < need('INAIL: VOCI DI TARIFFA'));
  const contributions: Contribution[] = cRows
    .filter((i) => i.x < 40 && /[A-Z]{3}/.test(i.str))
    .map((d) => {
      const r = cRows.filter((i) => Math.abs(i.y - d.y) <= 3);
      const at = (lo: number, hi: number) => num(r.find((i) => i.x >= lo && i.x < hi)?.str);
      return { description: d.str, rate: at(130, 170), taxable: at(170, 235), amount: at(235, 300) };
    });
  const contribTotal = cRows.find((i) => i.x > 500 && num(i.str) !== null);

  const result: ParsedPayslip = {
    month,
    contract: {
      level: c['LIVELLO'] ?? null, partTimePct: num(c['%PARTTIME']), qualification: c['DESCRIZIONEQUALIFICA'] ?? null,
      contractType: Object.entries(c).find(([k]) => k.startsWith('CONTRATTODILAVORO'))?.[1] ?? null, hiredOn: c['ASSUNZIONE'] ?? null, endsOn: c['SCADENZACONTR.'.replace(/[\s.]/g, '')] ?? null,
    },
    pay: {
      base: num(base['RETR.BASE'.replace(/[\s.]/g, '')]), contingency: num(base['IND.CONTING.'.replace(/[\s.]/g, '')]),
      thirdElement: num(base['TERZOELEM']), edr: num(base['E.D.R.E/B'.replace(/[\s.]/g, '')]), healthAssist: num(base['ASSISTENZASANITAR']),
      hourly: num(wk['RETRIBUZIONEORARIA']), monthly: num(wk['RETRIBUZIONEMENSILE']),
    },
    work: { daysPaid: num(wk['GG.RETRIBUITI'.replace(/[\s.]/g, '')]), daysWorked: num(wk['GG.LAVORATI'.replace(/[\s.]/g, '')]), hoursWorked: num(wk['ORELAVORATE']) },
    leave: { vacation: bucket(lv, 'F'), rol: bucket(lv, 'R'), exHolidays: bucket(lv, 'E') },
    items: lineItems,
    contributions,
    totals: {
      gross: num(fin['TOTALECOMPETENZE']) ?? (num(fin['NETTOINBUSTA']) !== null ? 0 : null), deductions: num(fin['TOTALETRATTENUTE']), net: num(fin['NETTOINBUSTA']),
      inpsTaxable: num(tot['IMPONIBILECONTRIBUTIVO']), tfrBase: num(tot['RETRIBUZIONEUTILETFR']), contributions: num(contribTotal?.str),
      taxable: num(tax['IMPONIBILEFISCALE']), irpefGross: num(tax['IRPEFLORDA']), employeeDeduction: num(items.find((i) => i.x >= 195 && i.x < 235 && i.y > taxY + 2 && i.y <= taxY + 14)?.str),
      irpefNet: num(irpefNet?.str), ytdTaxable: num(ytd['IMPONIBILEFISCALE']),
    },
    warnings,
  };

  const t = result.totals;
  if (t.gross !== null && t.net !== null && Math.abs(t.gross - (t.deductions ?? 0) - t.net) > 0.02)
    warnings.push(`totali non quadrano: ${t.gross} - ${t.deductions} != ${t.net}`);
  if (t.net === null) warnings.push('netto in busta non trovato');
  const sumE = lineItems.filter((l) => !l.memo).reduce((s, l) => s + (l.earning ?? 0), 0);
  const sumD = lineItems.reduce((s, l) => s + (l.deduction ?? 0), 0);
  if (t.gross !== null && Math.abs(sumE - t.gross) > 0.05) warnings.push(`somma voci competenze (${sumE.toFixed(2)}) != totale competenze (${t.gross})`);
  void sumD;
  return result;
}
