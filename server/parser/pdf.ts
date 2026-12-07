import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface Item { str: string; x: number; y: number; w: number }

/** Estrae gli item di testo della prima pagina con coordinate (y crescente verso il basso). */
export async function extractItems(data: Uint8Array): Promise<Item[]> {
  const doc = await getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise;
  const page = await doc.getPage(1);
  const { height } = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const items: Item[] = [];
  for (const it of content.items) {
    if (!('str' in it) || !it.str.trim()) continue;
    items.push({ str: it.str.trim(), x: Math.round(it.transform[4]), y: Math.round(height - it.transform[5]), w: Math.round(it.width) });
  }
  return items;
}
