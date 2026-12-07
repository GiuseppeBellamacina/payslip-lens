# payslip-lens

Dashboard locale e reattiva per i propri **cedolini in PDF**: legge i file da una cartella, estrae i dati in un database SQLite di progetto e li mostra in una dashboard React animata. Se aggiungi, modifichi o togli un PDF dalla cartella, la dashboard si aggiorna da sola.

![Panoramica (dati dimostrativi)](docs/demo-panoramica.png)
![Stipendio (dati dimostrativi)](docs/demo-stipendio.png)

## Cosa mostra

- **Panoramica**: netto del mese, confronto col precedente, totali, dove va il lordo (netto, contributi, IRPEF, altre trattenute), andamento, mesi mancanti e anomalie.
- **Stipendio**: retribuzione, contributi e imposte del mese; scomposizione del lordo mese per mese.
- **Ferie e permessi**: ferie, ROL ed ex festività (residui anni precedenti, maturati, goduti, saldo) e andamento nel tempo.
- **Cambiamenti**: cosa è cambiato da un cedolino al successivo (part-time, retribuzione base, scadenza contratto, voci nuove o sparite).
- **Voci** e **Mesi**: tabelle consultabili e filtrabili.

## Privacy

Il repository **non contiene dati personali**. I PDF e il database (`data/`) sono esclusi da git; il parser non salva nome, codice fiscale, IBAN né indirizzo, solo valori economici, contrattuali e di ferie. I test usano fixture sintetiche e uno script (`npm run check:privacy`, eseguito anche dall'hook pre-commit) blocca PDF, database, IBAN e codici fiscali.

## Avvio

Serve Node 24 o successivo.

```bash
npm install
cp .env.example .env     # imposta PAYSLIP_DIR con la cartella dei PDF
npm run dev              # server + watcher + interfaccia su http://localhost:5173
```

Per una prova senza PDF, con dati fittizi: `npm run demo` (http://localhost:4310).

`npm run build` e poi `npm start` servono tutto da un'unica porta (4310).

## Formato supportato

Parser tarato sui cedolini del gestionale JOB (Sistemi S.p.A.) con layout a colonne e testo selezionabile, un PDF per mese. Se il layout cambia, i totali che non quadrano compaiono come anomalie nella dashboard invece di sparire in silenzio. Per ritarare l'estrazione su un nuovo layout: `server/parser/parse.ts` (incrementa `PARSER_VERSION` per rielaborare i PDF già importati).

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run dev` | server con watcher + frontend in sviluppo |
| `npm run demo` | build e avvio con dati fittizi |
| `npm test` | test (parser, DB, API) |
| `npm run typecheck` | controllo dei tipi |
| `npm run lint` | lint con Biome |
| `npm run check:privacy` | cerca dati personali nei file tracciati |

## Stack

Node, TypeScript, `node:sqlite`, Hono, chokidar, pdfjs-dist · React, Vite, Tailwind, Motion, Recharts.
