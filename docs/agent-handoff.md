# Handoff tra agenti

- **Obiettivo/issue:** Avvio prima bozza funzionante di Match Analysis Pro (R1–R5 UI con dati `SIMULATO` + scheletro Python `src/match_analysis/`).
- **Branch o PR:** Da verificare/creare tramite pannello GitHub di AI Studio (`YKMIDK/football-analyzer`).
- **Stato:** implementazione (prima bozza pronta per revisione e push manuale).
- **Ultimo aggiornamento:** 2026-12-22
- **Decisioni confermate:** `docs/decisions/0001-stack-ibrido-python-web.md`.
- **File modificati:**
  - Config e regole aggiornate dagli allegati: `.env.example`, `.gitignore`, `AGENTS.md`, `avvia-demo.bat`, `CLAUDE.md`, `GEMINI.md`, `pyproject.toml`, `README.md`, `ROADMAP.md`, `SECURITY.md`.
  - Documentazione allineata: `docs/project-brief.md`, `docs/agent-handoff.md`, `docs/decisions/0001-stack-ibrido-python-web.md`.
  - Pacchetto Python: `src/match_analysis/__init__.py`, `src/match_analysis/models.py`, `src/match_analysis/replay.py` (fix CLI `pitch_replay.cli` + shim Windows `WinError 32` per `.parquet`/`.npz`), `tests/test_models.py`.
  - Accelerazione GPU gratuita: `notebooks/colab_extract.ipynb` (esegue `pitch-replay extract` su T4 GPU e genera `tracking_bundle.zip` con `tracking/` + `tracking_web.json` per la UI web).
  - Prototipo UI web interattivo (anteprima in AI Studio): `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/index.css`, `src/types.ts`, `src/utils/homography.ts`, `src/data/demoData.ts`, `src/App.tsx`, `src/components/*`.
- **Verifiche e risultati:** Build e TypeScript lint eseguiti sull'app web (dettagli nella risposta finale). `pytest` e `pitch-replay` non eseguiti nell'ambiente sandbox Node di AI Studio; vanno verificati su Windows via `avvia-demo.bat` o `pytest`.
- **Problemi o limiti aperti:** La parte Python (`pitch-replay`) non gira nell'anteprima web di AI Studio; la UI web usa dati `SIMULATO` salvati in `localStorage` e permette di caricare un MP4 locale solo nel browser senza upload.
- **Prossima azione:** Revisionare le modifiche, premere il pulsante GitHub in chat per committare/pushare sul repository, poi testare `avvia-demo.bat` su Windows.
- **Autorizzazione GitHub:** richiesta esplicitamente dall'utente; push manuale tramite pannello GitHub di AI Studio.
