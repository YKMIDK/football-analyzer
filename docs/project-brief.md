# Brief del progetto — Match Analysis Pro

## Idea in una frase

Strumento gratuito e locale di **Video Analysis professionale** e **Match Analysis** per preparare le partite analizzando squadre, giocatori e allenatori con tracciabilità rigorosa delle evidenze — con modulo **Tracking 2D opzionale** quando si dispone di una camera larga fissa.

## Problema e persone coinvolte

- Chi userà il risultato: allenatore, match analyst e staff tecnico di club dilettantistici o giovanili.
- Problema concreto: trasformare qualsiasi video di partita (TV, streaming, highlights o camera tattica) e le osservazioni in campo in clip taggate con precisione, schede su squadra/giocatori/allenatore, KPI verificabili e un piano partita pronto per lo spogliatoio, senza software costosi o GPU dedicate.
- Contesto d'uso: PC Windows, 16 GB di RAM, senza GPU dedicata, budget zero.

## Obiettivi e non-obiettivi

- Obiettivi principali (funzionano subito nel browser, zero Python/GPU):
  - **01 Flusso partita**: checklist guidata in 5 passi + metadati partita, moduli, allenatori e tipo di ripresa.
  - **02 Video analisi**: player MP4 locale con avanzamento fotogramma per fotogramma, scorciatoie tastiera (`Space`, `←`/`→`, `I`/`O`, `1–8`), tagging guidato in 3 step (fase+esito, chi/quando/zona 3×3, evidenza osservabile), playlist filtrabile ed export CSV/JSON.
  - **03 Match analysis**: analisi separata di avversaria e propria squadra su **Squadra (4 aree)**, **Giocatori chiave** e **Allenatore** (profilo tattico-decisionale).
  - **04 KPI e Piano**: KPI auto-calcolati direttamente dai tag reali (definizione, denominatore, fonte, `N`, stato `VERIFICATO`/`SIMULATO`/`NON VALUTABILE`), Piano Partita (`IN_POSSESSO`, `NON_POSSESSO`, `TRANSIZIONI_PIA`), finding classificati ed export stampa/PDF e Markdown.
- Modulo opzionale (per camera larga che riprende tutto il campo):
  - **05 Tracking 2D (opt)**: supporto a `pitch-replay` (locale o notebook Google Colab T4 GPU `notebooks/colab_extract.ipynb`) e import `tracking_web.json` con swap Casa↔Ospite ed esclusione arbitro.
- Non-obiettivi:
  - Il tracking 2D automatico non è un prerequisito del flusso di lavoro quotidiano.
  - Nessuna diagnosi psicologica (solo comportamenti osservabili).
  - Nessun commit di video, dati reali di giocatori o PDF di riferimento nel repository.
  - Nessuna copia o modifica del codice sorgente di `pitch-replay`.

## Vincoli confermati

- UI e documentazione in italiano.
- Ogni affermazione è classificata come `FATTO`, `MISURA`, `INFERENZA` o `RACCOMANDAZIONE`, con fonte.
- Dati di prova marcati esplicitamente `SIMULATO`; carenza video marcata `NON VALUTABILE`.
- Dipendenza esterna opzionale: `pitch-replay` fissata al commit `ad04c016ee34b46ac389d6dbb6d4b2e926fe9077`.
- Budget zero; PC Windows, 16 GB RAM, senza GPU dedicata.

## Stato attuale

- UI web riprogettata sui 5 moduli guidati (`Flusso partita`, `Video analisi`, `Match analysis`, `KPI e Piano`, `Tracking 2D (opt)`) con dati `SIMULATO` e persistenza locale `localStorage` (`match-analysis-pro-state-v2`).
- Pacchetto Python opzionale `src/match_analysis/` (`models.py`, `replay.py` con fix Windows `WinError 32`, `export_web.py` allineato allo schema reale `frames.parquet`) e notebook `notebooks/colab_extract.ipynb` per GPU T4 gratuita su Google Colab.
