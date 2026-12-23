# Brief del progetto — Match Analysis Pro

## Idea in una frase

Strumento gratuito e locale di video e match analysis per analizzare la propria squadra e le avversarie con tracciabilità rigorosa delle evidenze.

## Problema e persone coinvolte

- Chi userà il risultato: allenatore, match analyst e staff tecnico di club dilettantistici o giovanili.
- Problema concreto: trasformare clip video (10–30 s senza stacchi) e osservazioni in campo in replay 2D, eventi taggati, schede squadra e report verificabili, senza software costosi.
- Contesto d'uso: PC Windows, 16 GB di RAM, senza GPU dedicata, budget zero.

## Obiettivi e non-obiettivi

- Obiettivi:
  - R1: Replay 2D (demo → video reale tramite `pitch-replay` → correzione identità e squadre).
  - R2: Modello dati ed eventi condiviso (`src/match_analysis/models.py` e UI web).
  - R3: Video Analysis con player locale, tagging rapido ed elenco clip.
  - R4: Schede strutturate per propria squadra e avversaria sulle 4 aree (tattica, tecnica, fisica, psicologica osservabile).
  - R5: KPI con definizione/denominatore/fonte/N, finding classificati e report esportabile.
- Non-obiettivi:
  - Nessuna diagnosi psicologica (solo comportamenti osservabili).
  - Nessun commit di video, dati reali di giocatori o PDF di riferimento nel repository.
  - Nessuna copia o modifica del codice sorgente di `pitch-replay`.

## Vincoli confermati

- UI e documentazione in italiano.
- Ogni affermazione è classificata come `FATTO`, `MISURA`, `INFERENZA` o `RACCOMANDAZIONE`, con fonte.
- Dati di prova marcati esplicitamente `SIMULATO`; carenza video marcata `NON VALUTABILE`.
- Dipendenza esterna: `pitch-replay` fissata al commit `ad04c016ee34b46ac389d6dbb6d4b2e926fe9077`.
- Budget zero; PC Windows, 16 GB RAM, senza GPU dedicata.

## Stato attuale

- Prima bozza funzionante della UI web interattiva (React + Vite + TypeScript + Tailwind) con dati `SIMULATO` e persistenza locale `localStorage`.
- Struttura base del pacchetto Python `src/match_analysis/` (`models.py`, `replay.py`) e test base `tests/test_models.py` pronta per Windows/Python 3.11+.
