# ADR 0002 — Focus su Video Analysis e Match Analysis (Tracking 2D opzionale)

- **Data:** 2026-12-22
- **Stato:** Accettata

## Contesto

Durante la prova reale su `data/video/Roma-Juventus 1.mp4` (12 s / 360 frame @ 30 fps) su PC Windows senza GPU dedicata:

- L'estrazione CPU di `pitch-replay` richiede 8–10 minuti per una singola clip breve.
- Su riprese televisive/highlights senza camera larga fissa, l'errore di calibrazione medio è risultato 2,199 m (210/360 frame utilizzabili), l'arbitro non è stato distinto e i colori Casa/Ospite sono stati invertiti.

Questo rende il tracking 2D automatico inadatto come passo obbligatorio per preparare partite ogni settimana.

## Decisione

1. Rendere **Video Analysis guidata** (player locale, scorciatoie, tagging 3 step, zone 3×3, esiti, playlist CSV/JSON) e **Match Analysis** (squadra 4 aree, giocatori chiave, allenatore, KPI auto-calcolati dai tag, Piano Partita ed export PDF/Markdown) il cuore dell'app web, utilizzabile su qualsiasi video senza Python né GPU.
2. Mantenere il **Tracking 2D (`pitch-replay` + notebook Colab T4 + import `tracking_web.json`)** come modulo esplicitamente **opzionale** (`05 Tracking 2D (opt)`), pensato per quando si dispone di una camera larga fissa che inquadra tutto il campo.
3. Non copiare né modificare il sorgente di `pitch-replay`; mantenere la correzione 1-click Casa↔Ospite e l'esclusione tracce arbitro/rumore direttamente nella vista web.

## Conseguenze

- Positivi: preparazione partita immediata su PC standard, zero attese CPU, analisi più precisa e utile per allenatori e match analyst.
- Compromessi: senza camera larga i dati spaziali continui non sono generati automaticamente; si usano le zone 3×3 e i tag manuali guidati, dichiarando `NON VALUTABILE` dove il video non è sufficiente.
- File coinvolti: `src/types.ts`, `src/data/demoData.ts`, `src/App.tsx`, `src/components/WorkflowHomeView.tsx`, `src/components/VideoTagView.tsx`, `src/components/MatchAnalysisView.tsx`, `src/components/ReportView.tsx`, `src/components/TrackingOptionalView.tsx`.
