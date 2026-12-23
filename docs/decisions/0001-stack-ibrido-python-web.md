# Decisione: Architettura ibrida Python (`pitch-replay`) + Prototipo Web React

- Stato: proposta
- Data: 2026-12-22
- Contesto: Il progetto richiede elaborazione video locale gratuita su Windows (`pitch-replay` fissato a commit in `pyproject.toml`) e una UI interattiva in italiano utilizzabile anche in anteprima in Google AI Studio.
- Scelta:
  - Backend/CLI locale Python in `src/match_analysis/` (`models.py`, `replay.py`) senza copiare codice di `pitch-replay`.
  - UI web interattiva React + Vite + TypeScript + Tailwind (dati `SIMULATO` + `localStorage` + caricamento locale MP4 lato browser) per rendere subito testabili i flussi R1–R5.
- Alternative considerate:
  - Solo CLI Python: non sfrutta l'anteprima interattiva di AI Studio e non offre player/tagging visivo immediato.
  - Backend Node.js per video processing: incompatibile con la dipendenza scelta `pitch-replay`.
- Conseguenze e limiti: La parte video reale gira su Windows via Python; la UI web esporta JSON compatibile col modello dati Python.
- Approvata da: in attesa di conferma proprietario
