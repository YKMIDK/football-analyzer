"""Entrypoint CLI per il replay 2D basato sulla dipendenza esterna pitch-replay.

Non copia né modifica codice di pitch-replay: delega alla libreria installata
al commit fissato in pyproject.toml.

Uso:
    python -m match_analysis.replay demo
    python -m match_analysis.replay video data/video/estratto.mp4
"""

from __future__ import annotations

import argparse
import importlib
import subprocess
import sys
from pathlib import Path


def _require_pitch_replay() -> object:
    try:
        return importlib.import_module("pitch_replay")
    except ModuleNotFoundError as exc:
        print(
            "Errore: pacchetto 'pitch-replay' non installato.\n"
            "Esegui: pip install -e . (o pip install -e '.[video]' per video reali).",
            file=sys.stderr,
        )
        raise SystemExit(1) from exc


def cmd_demo() -> int:
    _require_pitch_replay()
    print("[SIMULATO] Avvio demo pitch-replay (dati dimostrativi).")
    try:
        return subprocess.call([sys.executable, "-m", "pitch_replay", "demo"])
    except OSError as exc:
        print(f"Impossibile avviare la demo pitch-replay: {exc}", file=sys.stderr)
        return 1


def cmd_video(video_path: Path) -> int:
    if not video_path.exists():
        print(f"File video non trovato: {video_path}", file=sys.stderr)
        return 1
    _require_pitch_replay()
    print(
        f"[VIDEO REALE] Elaborazione locale di {video_path} "
        "(consigliati 10-30 secondi senza stacchi)."
    )
    try:
        return subprocess.call([sys.executable, "-m", "pitch_replay", str(video_path)])
    except OSError as exc:
        print(f"Impossibile avviare pitch-replay sul video: {exc}", file=sys.stderr)
        return 1


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="match_analysis.replay",
        description="Wrapper CLI per Replay 2D di Match Analysis Pro.",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("demo", help="Avvia la sequenza dimostrativa.")
    vid = sub.add_parser("video", help="Elabora un estratto video locale (MP4).")
    vid.add_argument("path", type=Path, help="Percorso del file video locale.")

    args = parser.parse_args(argv)
    if args.command == "demo":
        return cmd_demo()
    return cmd_video(args.path)


if __name__ == "__main__":
    raise SystemExit(main())
