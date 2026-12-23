"""Entrypoint CLI per il replay 2D basato sulla dipendenza esterna pitch-replay.

Non copia né modifica codice di pitch-replay: delega a `pitch_replay.cli`
installato al commit fissato in pyproject.toml. Su Windows applica un piccolo
shim temporaneo attorno a `tempfile.NamedTemporaryFile` per file `.parquet` e
`.npz`, evitando `[WinError 32]` quando `df.to_parquet(f.name)` o
`np.savez(f.name)` riaprono il percorso mentre l'handle è ancora aperto.

Uso:
    python -m match_analysis.replay demo
    python -m match_analysis.replay video data/video/estratto.mp4
"""

from __future__ import annotations

import argparse
import contextlib
import importlib
import os
import sys
import tempfile
from pathlib import Path
from typing import Iterator


class _UnlockedTempPath:
    def __init__(self, name: str) -> None:
        self.name = name

    def close(self) -> None:
        pass


@contextlib.contextmanager
def _windows_safe_tempfile_patch() -> Iterator[None]:
    """Evita WinError 32 su Windows quando pitch-replay passa `.name` a pyarrow/numpy."""
    if sys.platform != "win32":
        yield
        return

    original = tempfile.NamedTemporaryFile

    def _safe_ntf(*args, **kwargs):
        suffix = kwargs.get("suffix") or ""
        if suffix in (".parquet", ".npz"):
            @contextlib.contextmanager
            def _cm():
                fd, tmp_name = tempfile.mkstemp(
                    suffix=suffix,
                    prefix=kwargs.get("prefix") or "tmp",
                    dir=kwargs.get("dir"),
                )
                os.close(fd)
                try:
                    yield _UnlockedTempPath(tmp_name)
                finally:
                    if kwargs.get("delete", True) and os.path.exists(tmp_name):
                        try:
                            os.remove(tmp_name)
                        except OSError:
                            pass

            return _cm()
        return original(*args, **kwargs)

    tempfile.NamedTemporaryFile = _safe_ntf  # type: ignore[assignment]
    try:
        yield
    finally:
        tempfile.NamedTemporaryFile = original  # type: ignore[assignment]


def _run_pitch_replay(cli_args: list[str]) -> int:
    """Invoca pitch_replay.cli:main in-process (necessario per lo shim Windows)."""
    try:
        cli_module = importlib.import_module("pitch_replay.cli")
    except ModuleNotFoundError:
        print(
            "Errore: pacchetto 'pitch-replay' non installato.\n"
            "Esegui: pip install -e . (o pip install -e '.[video]' per video reali).",
            file=sys.stderr,
        )
        return 1

    main_fn = getattr(cli_module, "main", None)
    if not callable(main_fn):
        print(
            "Errore: entry point pitch_replay.cli:main non trovato nella versione installata.",
            file=sys.stderr,
        )
        return 1

    prev_argv = sys.argv
    sys.argv = ["pitch-replay", *cli_args]
    try:
        with _windows_safe_tempfile_patch():
            result = main_fn()
        return int(result) if isinstance(result, int) else 0
    except SystemExit as exc:
        return int(exc.code) if isinstance(exc.code, int) else 0
    finally:
        sys.argv = prev_argv


def cmd_demo() -> int:
    print("[SIMULATO] Avvio demo pitch-replay (dati dimostrativi).")
    return _run_pitch_replay(["demo"])


def cmd_video(video_path: Path, out_root: Path, every: int, force_calibrate: bool) -> int:
    if not video_path.exists():
        print(f"File video non trovato: {video_path}", file=sys.stderr)
        return 1

    clip_dir = out_root / video_path.stem
    calibration_path = clip_dir / "calibration.json"
    tracking_dir = clip_dir / "tracking"
    clip_dir.mkdir(parents=True, exist_ok=True)

    print(
        f"[VIDEO REALE] Elaborazione locale di {video_path} "
        "(consigliati 10-30 secondi senza stacchi)."
    )

    if force_calibrate or not calibration_path.exists():
        print(f"\n[1/3] Calibrazione campo -> {calibration_path}")
        rc = _run_pitch_replay(
            ["calibrate", str(video_path), "-o", str(calibration_path), "--every", str(every)]
        )
        if rc != 0:
            return rc
    else:
        print(f"\n[1/3] Uso calibrazione esistente: {calibration_path}")

    print(f"\n[2/3] Estrazione tracking -> {tracking_dir}")
    rc = _run_pitch_replay(
        [
            "extract",
            str(video_path),
            "-o",
            str(tracking_dir),
            "--calibration",
            str(calibration_path),
        ]
    )
    if rc != 0:
        return rc

    print(f"\n[3/3] Apertura replay 2D -> {tracking_dir}")
    return _run_pitch_replay(["view", str(tracking_dir)])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="match_analysis.replay",
        description="Wrapper CLI per Replay 2D di Match Analysis Pro.",
    )
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("demo", help="Avvia la sequenza dimostrativa di pitch-replay.")

    vid = sub.add_parser(
        "video",
        help="Calibra, estrae il tracking e apre il replay 2D da un video locale (MP4).",
    )
    vid.add_argument("path", type=Path, help="Percorso del file video locale.")
    vid.add_argument(
        "-o",
        "--out-dir",
        type=Path,
        default=Path("build"),
        help="Cartella locale per calibration.json e tracking (default: build).",
    )
    vid.add_argument(
        "--every",
        type=int,
        default=4,
        help="Passo in secondi tra frame mostrati in calibrazione (default: 4).",
    )
    vid.add_argument(
        "--force-calibrate",
        action="store_true",
        help="Rigenera calibration.json anche se già presente.",
    )

    args = parser.parse_args(argv)
    if args.command == "demo":
        return cmd_demo()
    return cmd_video(args.path, args.out_dir, args.every, args.force_calibrate)


if __name__ == "__main__":
    raise SystemExit(main())
