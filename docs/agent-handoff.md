# Handoff tra agenti

- **Obiettivo/issue:** Riprogettazione di Match Analysis Pro con focus principale su Video Analysis guidata e Match Analysis (squadra, giocatori, allenatore, KPI auto-calcolati e Piano Partita), mantenendo il Tracking 2D (`pitch-replay` / Google Colab) come modulo opzionale.
- **Branch o PR:** Da verificare/creare tramite pannello GitHub di AI Studio (`YKMIDK/football-analyzer`).
- **Stato:** implementazione completata e ripulita dai componenti v1 inutilizzati; pronta per revisione e verifica build/lint.
- **Ultimo aggiornamento:** 2026-12-22
- **Decisioni confermate:**
  - `docs/decisions/0001-stack-ibrido-python-web.md`
  - `docs/decisions/0002-focus-video-e-match-analysis.md`
- **File modificati o aggiunti in questo giro:**
  - UI web: `src/types.ts`, `src/data/demoData.ts`, `src/App.tsx`, `src/components/WorkflowHomeView.tsx`, `src/components/VideoTagView.tsx`, `src/components/MatchAnalysisView.tsx`, `src/components/ReportView.tsx`, `src/components/TrackingOptionalView.tsx`.
  - Rimossi componenti v1 non più referenziati: `src/components/EventsView.tsx`, `src/components/ReplayView.tsx`, `src/components/TeamCardsView.tsx`.
  - Documentazione allineata: `ROADMAP.md`, `docs/project-brief.md`, `docs/decisions/0002-focus-video-e-match-analysis.md`, `docs/agent-handoff.md`.
  - Python e Colab (mantenuti per il modulo opzionale Tracking 2D): `src/match_analysis/models.py`, `src/match_analysis/replay.py` (shim Windows `WinError 32`), `src/match_analysis/export_web.py` (schema reale `frames.parquet`), `notebooks/colab_extract.ipynb`.
- **Verifiche e risultati:** `compile_applet` e `lint_applet` eseguiti sull'app web (esito riportato nella risposta finale). `pytest` e `pitch-replay` non girano nell'ambiente sandbox Node di AI Studio.
- **Problemi o limiti aperti:** Il tracking automatico richiede camera larga fissa e preferibilmente GPU (Colab T4). La UI web funziona interamente in locale nel browser con persistenza `localStorage` (`match-analysis-pro-state-v2`).
- **Prossima azione:** Provare il flusso completo (`01 Flusso partita` → `02 Video analisi` → `03 Match analysis` → `04 KPI e Piano`) su una partita reale; se si vuole salvare su GitHub, revisionare il diff e confermare il push manuale dal pannello GitHub.
- **Autorizzazione GitHub:** nessun push automatico; attendere conferma esplicita dell'utente.
