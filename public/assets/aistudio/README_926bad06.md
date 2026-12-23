# Match Analysis Pro
Video e match analysis per la propria squadra e le avversarie.

## Avvio (Windows)
Servono Python 3.12 e Git. Doppio clic su `avvia-demo.bat`.

## Video reale
    pip install -e ".[video]"
    python -m match_analysis.replay video data/video/estratto.mp4
Usa un estratto di 10-30 secondi, senza stacchi.

## Agenti
- Claude Code: legge `CLAUDE.md`. Codex: `AGENTS.md`. Antigravity/Gemini: `GEMINI.md`.
- Google AI Studio: importa il repo e, se serve, incolla: "Leggi AGENTS.md, docs/project-brief.md, ROADMAP.md e docs/agent-handoff.md prima di modificare." Può lavorare sui file; non contare sull'anteprima per eseguire la parte Python.

## Crediti
Replay: [pitch-replay](https://github.com/Sujar-Henry/pitch-replay), MIT, © 2026 Sujar Henry.
