import { describe, expect, it } from 'vitest';
import { num, parsePayslip } from './parse.ts';
import type { Item } from './pdf.ts';

// Fixture sintetica: layout a coordinate del gestionale, tutti i valori sono inventati.
const t = (x: number, y: number, str: string, w = str.length * 4): Item => ({ x, y, str, w });
const fixture = (): Item[] => [
  t(384, 68, 'MARZO 2030'),
  t(496, 144, 'LIVELLO'), t(522, 144, '% PART TIME'), t(402, 144, 'DESCRIZIONE QUALIFICA'), t(260, 144, 'CONTRATTO DI LAVORO'), t(168, 144, 'SCADENZA CONTR.'),
  t(496, 157, '3'), t(536, 157, '50,00'), t(402, 157, 'IMPIEG.'), t(260, 157, 'Commercio'), t(168, 157, '31/12/2031'),
  t(39, 169, 'RETR.BASE'), t(102, 169, 'IND.CONTING.'), t(54, 179, '1.000,00000'), t(122, 179, '500,00000'),
  t(99, 208, 'FERIE'),
  t(31, 218, 'RES. ANNI PREC.'), t(77, 218, 'MATURATI'), t(114, 218, 'GODUTI'), t(153, 218, 'RESIDUI TOTALI'),
  t(208, 218, 'RES. ANNI PREC.'), t(255, 218, 'MATURATI'), t(291, 218, 'GODUTI'), t(334, 218, 'RESIDUI TOTALI'),
  t(54, 224, '2,00'), t(93, 224, '10,00'), t(114, 224, '4,00'), t(180, 224, '8,00'), t(365, 224, '0,50-'),
  t(32, 262, 'SETT. RETR.'), t(67, 262, 'GG. RETRIBUITI'), t(111, 262, 'GG. LAVORATI'), t(159, 262, 'ORE LAVORATE'), t(319, 262, 'RETRIBUZIONE ORARIA'), t(473, 262, 'RETRIBUZIONE MENSILE'),
  t(47, 273, '4'), t(82, 273, '26'), t(134, 273, '20'), t(179, 273, '80,00'), t(354, 273, '9,00000'), t(534, 273, '1.500,00'),
  t(32, 286, 'VOCE'),
  t(42, 302, '0'), t(52, 302, 'Retribuzione ordinaria'), t(260, 302, 'ORE'), t(315, 302, '150,000'), t(359, 302, '9,00000'), t(505, 302, '1.350,00'),
  t(38, 313, '83'), t(52, 313, 'Quota TFR vers. al F.Tesoreria'), t(508, 313, '99,99'),
  t(34, 324, '290'), t(52, 324, 'Acconto'), t(435, 324, '100,00'),
  t(34, 335, '821'), t(52, 335, 'Addizionale Dovuta'), t(242, 335, '2030'), t(508, 335, '40,00'),
  t(32, 590, 'IMPONIBILE CONTRIBUTIVO'), t(155, 590, 'RETRIBUZIONE UTILE TFR'), t(63, 603, '1.350,00'), t(192, 603, '1.400,00'),
  t(31, 613, 'DESCRIZIONE CONTRIBUTO'), t(31, 627, 'INPS'), t(140, 627, '9,190'), t(186, 627, '1.350,00'), t(245, 627, '124,07'), t(541, 648, '124,07'),
  t(270, 657, 'INAIL: VOCI DI TARIFFA'),
  t(40, 681, 'IMPONIBILE FISCALE'), t(102, 681, 'IRPEF LORDA'), t(162, 681, 'DETR. LAV.DIPENDENTE'), t(73, 692, '1.225,93'), t(135, 692, '281,96'), t(211, 692, '160,68'),
  t(40, 725, 'IMPONIBILE FISCALE'), t(67, 734, '3.000,00'),
  t(201, 791, 'TOTALE COMPETENZE'), t(271, 791, 'TOTALE TRATTENUTE'), t(472, 791, 'NETTO IN BUSTA'),
  t(242, 803, '1.350,00'), t(315, 803, '224,07'), t(537, 803, '1.125,93'),
];

describe('num', () => {
  it('formato italiano', () => {
    expect(num('1.234,56')).toBe(1234.56);
    expect(num('0,33-')).toBe(-0.33);
    expect(num('IMPIEG')).toBeNull();
  });
});

describe('parsePayslip', () => {
  const p = parsePayslip(fixture());
  it('mese, contratto e retribuzione', () => {
    expect(p.month).toBe('2030-03');
    expect(p.contract).toMatchObject({ level: '3', partTimePct: 50, endsOn: '31/12/2031' });
    expect(p.pay).toMatchObject({ base: 1000, contingency: 500, hourly: 9, monthly: 1500 });
    expect(p.work).toMatchObject({ daysPaid: 26, daysWorked: 20, hoursWorked: 80 });
  });
  it('ferie e permessi (saldo negativo incluso)', () => {
    expect(p.leave.vacation).toEqual({ prev: 2, accrued: 10, used: 4, balance: 8 });
    expect(p.leave.rol.balance).toBe(-0.5);
  });
  it('voci: trattenute/competenze, memo escluse dai totali', () => {
    expect(p.items.map((i) => [i.code, i.memo])).toEqual([['0', false], ['83', true], ['290', false], ['821', true]]);
    expect(p.items[2].deduction).toBe(100);
    expect(p.items[0]).toMatchObject({ unit: 'ORE', quantity: 150, base: 9, earning: 1350 });
    expect(p.items[3].year).toBe(2030);
  });
  it('contributi, imposte e totali riconciliati', () => {
    expect(p.contributions[0]).toMatchObject({ description: 'INPS', rate: 9.19, taxable: 1350, amount: 124.07 });
    expect(p.totals).toMatchObject({ gross: 1350, deductions: 224.07, net: 1125.93, taxable: 1225.93, irpefGross: 281.96, employeeDeduction: 160.68, ytdTaxable: 3000, contributions: 124.07 });
    expect(p.warnings).toEqual([]);
  });
  it('segnala totali che non quadrano', () => {
    const bad = fixture().map((i) => (i.str === '1.125,93' ? { ...i, str: '999,00' } : i));
    expect(parsePayslip(bad).warnings.join()).toMatch(/non quadrano/);
  });
  it('rifiuta un PDF non riconosciuto', () => {
    expect(() => parsePayslip([t(1, 1, 'altro')])).toThrow(/non riconosciuto/);
  });
});
