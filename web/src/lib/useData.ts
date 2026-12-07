import { useCallback, useEffect, useRef, useState } from 'react';
import type { Data } from './types';

const get = <T,>(u: string) => fetch(u).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r.json() as Promise<T>; });

export interface Live { data: Data | null; error: string | null; lastSync: Date | null; justSynced: boolean }

/** Carica i dati e li ricarica quando il server segnala un nuovo cedolino (SSE). */
export function useData(): Live {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [justSynced, setJustSynced] = useState(false);
  const timer = useRef<number>(undefined);

  const load = useCallback(async () => {
    try {
      const [payslips, items, changes, contributions, meta] = await Promise.all([get('/api/payslips'), get('/api/items'), get('/api/changes'), get('/api/contributions'), get('/api/meta')]);
      setData({ payslips, items, changes, contributions, meta } as Data); setError(null); setLastSync(new Date());
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  }, []);

  useEffect(() => {
    void load();
    const es = new EventSource('/api/events');
    es.addEventListener('hello', () => void load()); // a ogni (ri)connessione: recupera da un server avviato in ritardo o riavviato
    es.addEventListener('sync', () => { void load(); setJustSynced(true); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setJustSynced(false), 4000); });
    return () => { es.close(); window.clearTimeout(timer.current); };
  }, [load]);

  // Finché il server non risponde, riprova da solo ogni 3 s.
  useEffect(() => {
    if (!error) return;
    const t = window.setInterval(() => void load(), 3000);
    return () => window.clearInterval(t);
  }, [error, load]);

  return { data, error, lastSync, justSynced };
}
