"""Converte l'output reale di pitch-replay (`frames.parquet`) in JSON per la UI web
e calcola i primi KPI verificabili dichiarando definizione, denominatore, fonte e N.

Non modifica né copia codice di pitch-replay: legge solo i file prodotti in `build/tracking/`.

Uso:
    python -m match_analysis.export_web build/tracking -o build/tracking_web.json
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any


def _norm_centered(val: Any, length: float) -> float | None:
    if val is None:
        return None
    v = float(val)
    if math.isnan(v) or math.isinf(v):
        return None
    pct = ((v + length / 2.0) / length) * 100.0
    return round(max(0.0, min(100.0, pct)), 2)


def _map_role_to_team(role: Any) -> str:
    r = str(role or "").strip().lower()
    if r in ("home", "propria"):
        return "HOME"
    if r in ("away", "avversaria"):
        return "AWAY"
    if r in ("referee", "ref", "arbitro"):
        return "REFEREE"
    return "UNKNOWN"


def _compute_real_kpis(
    df: Any,
    source_name: str,
    pitch_length: float,
    pitch_width: float,
) -> list[dict[str, Any]]:
    kpis: list[dict[str, Any]] = []
    unique_frames = int(df["frame"].nunique()) if "frame" in df.columns else 0
    ball_df = df[df["role"].astype(str).str.lower() == "ball"] if "role" in df.columns else df.iloc[0:0]
    people_df = df[df["role"].astype(str).str.lower() != "ball"] if "role" in df.columns else df

    unique_tracks = int(people_df["track_id"].nunique()) if "track_id" in people_df.columns else 0
    ball_frames = int(ball_df["frame"].nunique()) if "frame" in ball_df.columns else 0

    kpis.append(
        {
            "id": "KPI-REAL-FRAMES",
            "name": "Copertura pallone sui frame utilizzabili",
            "value": round((ball_frames / unique_frames) * 100.0, 1) if unique_frames else None,
            "unit": "%",
            "definition": "Percentuale di frame tracciati in cui il pallone è presente in frames.parquet.",
            "denominator": f"Frame presenti in tracking (N={unique_frames})",
            "source": source_name,
            "sampleSizeN": unique_frames,
            "status": "VERIFICATO" if unique_frames > 0 else "NON VALUTABILE",
            "team": "PROPRIA",
            "area": "TATTICA",
        }
    )

    kpis.append(
        {
            "id": "KPI-REAL-TRACKS",
            "name": "Tracce persona rilevate",
            "value": float(unique_tracks) if unique_tracks > 0 else None,
            "unit": " tracce",
            "definition": "Numero di track_id distinti non classificati come pallone (può includere arbitro o frammenti).",
            "denominator": f"Clip esportata ({unique_frames} frame)",
            "source": source_name,
            "sampleSizeN": unique_tracks,
            "status": "VERIFICATO" if unique_tracks > 0 else "NON VALUTABILE",
            "team": "PROPRIA",
            "area": "TATTICA",
        }
    )

    # Ampiezza e profondità parziale per team sui frame con >=4 giocatori visibili
    for role_key, team_label, team_name in [
        ("home", "PROPRIA", "home"),
        ("away", "AVVERSARIA", "away"),
    ]:
        tdf = df[df["role"].astype(str).str.lower() == role_key]
        if "observed" in tdf.columns:
            tdf = tdf[tdf["observed"] == True]  # noqa: E712
        widths: list[float] = []
        lengths: list[float] = []
        if not tdf.empty:
            for _, grp in tdf.groupby("frame"):
                if len(grp) >= 4:
                    widths.append(float(grp["y"].max() - grp["y"].min()))
                    lengths.append(float(grp["x"].max() - grp["x"].min()))
        if widths:
            avg_w = round(sum(widths) / len(widths), 1)
            avg_l = round(sum(lengths) / len(lengths), 1)
            kpis.append(
                {
                    "id": f"KPI-REAL-WIDTH-{role_key.upper()}",
                    "name": f"Ampiezza visibile squadra ({team_name})",
                    "value": avg_w,
                    "unit": " m",
                    "definition": (
                        "Distanza media su asse Y tra i due giocatori visibili più esterni "
                        "(campo {0}x{1} m; parziale se non sono inquadrati tutti gli 11).".format(
                            int(pitch_length), int(pitch_width)
                        )
                    ),
                    "denominator": f"Frame osservati con >=4 giocatori {team_name} (N={len(widths)})",
                    "source": source_name,
                    "sampleSizeN": len(widths),
                    "status": "VERIFICATO",
                    "team": team_label,
                    "area": "TATTICA",
                }
            )
            kpis.append(
                {
                    "id": f"KPI-REAL-LENGTH-{role_key.upper()}",
                    "name": f"Profondità visibile squadra ({team_name})",
                    "value": avg_l,
                    "unit": " m",
                    "definition": (
                        "Distanza media su asse X tra il giocatore visibile più arretrato e più avanzato "
                        "(misura parziale sui soli giocatori inquadrati)."
                    ),
                    "denominator": f"Frame osservati con >=4 giocatori {team_name} (N={len(lengths)})",
                    "source": source_name,
                    "sampleSizeN": len(lengths),
                    "status": "VERIFICATO",
                    "team": team_label,
                    "area": "TATTICA",
                }
            )
        else:
            kpis.append(
                {
                    "id": f"KPI-REAL-WIDTH-{role_key.upper()}",
                    "name": f"Ampiezza visibile squadra ({team_name})",
                    "value": None,
                    "unit": " m",
                    "definition": "Distanza media su asse Y tra i due giocatori visibili più esterni.",
                    "denominator": f"Frame con >=4 giocatori {team_name} (N=0)",
                    "source": source_name,
                    "sampleSizeN": 0,
                    "status": "NON VALUTABILE",
                    "team": team_label,
                    "area": "TATTICA",
                }
            )

    return kpis


def export_tracking_bundle(
    tracking_dir: Path,
    out_json: Path,
    target_fps: float = 10.0,
) -> dict[str, Any]:
    import pandas as pd

    parquet_path = tracking_dir / "frames.parquet"
    if not parquet_path.exists():
        raise FileNotFoundError(f"File non trovato: {parquet_path}")

    meta_path = tracking_dir / "match.json"
    pitch_length = 105.0
    pitch_width = 68.0
    fps = 30.0
    meta: dict[str, Any] = {}
    if meta_path.exists():
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
        pitch_length = float(meta.get("pitch_length", pitch_length))
        pitch_width = float(meta.get("pitch_width", pitch_width))
        fps = float(meta.get("fps", fps))

    df = pd.read_parquet(parquet_path)
    source_name = f"pitch-replay ({tracking_dir.name}/frames.parquet)"

    # Elenco tracce persona per la correzione manuale di squadra/arbitro in UI
    tracks: list[dict[str, Any]] = []
    people_df = df[df["role"].astype(str).str.lower() != "ball"] if "role" in df.columns else df
    if not people_df.empty and "track_id" in people_df.columns:
        for tid, grp in people_df.groupby("track_id", sort=True):
            dominant_role = (
                str(grp["role"].mode().iloc[0]) if "role" in grp.columns and not grp["role"].mode().empty else "unknown"
            )
            mean_conf = (
                round(float(grp["confidence"].dropna().mean()), 2)
                if "confidence" in grp.columns and not grp["confidence"].dropna().empty
                else None
            )
            tracks.append(
                {
                    "id": str(tid),
                    "defaultTeam": _map_role_to_team(dominant_role),
                    "role": dominant_role,
                    "frames": int(grp["frame"].nunique()),
                    "confidence": mean_conf,
                }
            )

    # Campiona i frame per mantenere fluido il player JSON nel browser
    step = max(1, round(fps / max(1.0, target_fps)))
    frame_numbers = sorted(int(f) for f in df["frame"].unique()) if "frame" in df.columns else []
    keep_frames = set(frame_numbers[::step])
    if frame_numbers:
        keep_frames.add(frame_numbers[-1])

    frames_out: list[dict[str, Any]] = []
    for frame_idx, grp in df.groupby("frame", sort=True):
        if int(frame_idx) not in keep_frames:
            continue
        t_val = float(grp["t"].iloc[0]) if "t" in grp.columns else int(frame_idx) / fps
        players_list: list[dict[str, Any]] = []
        ball_obj: dict[str, float] | None = None

        for _, row in grp.iterrows():
            nx = _norm_centered(row.get("x"), pitch_length)
            ny = _norm_centered(row.get("y"), pitch_width)
            if nx is None or ny is None:
                continue
            role = str(row.get("role", "")).lower()
            if role == "ball":
                ball_obj = {"x": nx, "y": ny}
            else:
                players_list.append(
                    {
                        "id": str(row.get("track_id", len(players_list) + 1)),
                        "team": _map_role_to_team(role),
                        "x": nx,
                        "y": ny,
                        "observed": bool(row.get("observed", True)),
                    }
                )
        entry: dict[str, Any] = {"t": round(t_val, 3), "players": players_list}
        if ball_obj is not None:
            entry["ball"] = ball_obj
        frames_out.append(entry)

    kpis = _compute_real_kpis(df, source_name, pitch_length, pitch_width)

    payload: dict[str, Any] = {
        "source": source_name,
        "status": "VERIFICATO",
        "pitch_length": pitch_length,
        "pitch_width": pitch_width,
        "coordinateSystem": "centered_meters_normalized_0_100",
        "tracks": tracks,
        "kpis": kpis,
        "frames": frames_out,
    }
    out_json.parent.mkdir(parents=True, exist_ok=True)
    out_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return payload


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="match_analysis.export_web",
        description="Esporta tracking reali di pitch-replay in tracking_web.json per la UI.",
    )
    parser.add_argument("tracking_dir", type=Path, help="Cartella contenente frames.parquet.")
    parser.add_argument(
        "-o",
        "--out",
        type=Path,
        default=Path("build/tracking_web.json"),
        help="File JSON di uscita (default: build/tracking_web.json).",
    )
    parser.add_argument(
        "--fps",
        type=float,
        default=10.0,
        help="Frequenza massima campionata nel JSON browser (default: 10 fps).",
    )
    args = parser.parse_args(argv)
    payload = export_tracking_bundle(args.tracking_dir, args.out, target_fps=args.fps)
    print(
        f"Esportato {args.out}: {len(payload['frames'])} frame, "
        f"{len(payload['tracks'])} tracce, {len(payload['kpis'])} KPI reali."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
