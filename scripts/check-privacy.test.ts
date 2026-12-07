import { describe, expect, it } from 'vitest';
// @ts-expect-error modulo .mjs senza tipi
import { scanText } from './check-privacy.mjs';

describe('check privacy', () => {
  it('rileva IBAN e codice fiscale (valori fittizi)', () => {
    expect(scanText('IT60 X054 2811 1010 0000 0123 456')).toContain('IBAN');
    expect(scanText('RSSMRA80A01H501U')).toContain('codice fiscale');
  });
  it('lascia passare testo normale', () => {
    expect(scanText('Retribuzione ordinaria 1.234,56')).toEqual([]);
  });
});
