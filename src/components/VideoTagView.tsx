import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Crosshair,
  Download,
  FileJson,
  Film,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  DataStatus,
  EpistemicType,
  EventTag,
  PlayerRef,
  TeamSide,
} from '../types';
import {
  applyHomography,
  computeHomography,
  Point2D,
} from '../utils/homography';

interface VideoTagViewProps {
  events: EventTag[];
  players: PlayerRef[];
  onAddEvent: (event: EventTag) => void;
  onDeleteEvent: (id: string) => void;
  onOpenReplay: () => void;
}

type InteractionMode = 'view' | 'calibrate' | 'track';
type CalibPreset = 'full' | 'left_half' | 'right_half' | 'penalty_left';

interface ManualTrackMark {
  id: string;
  t: number;
  team: TeamSide | 'BALL';
  label: string;
  videoX: number;
  videoY: number;
  pitchX: number;
  pitchY: number;
}

interface ImportedTrackPlayer {
  id: string;
  team: 'PROPRIA' | 'AVVERSARIA' | 'HOME' | 'AWAY' | 'UNKNOWN';
  x: number;
  y: number;
  jersey?: number;
}

interface ImportedTrackFrame {
  t: number;
  players: ImportedTrackPlayer[];
  ball?: { x: number; y: number };
}

const CALIB_PRESETS: Record<
  CalibPreset,
  { label: string; dst: [Point2D, Point2D, Point2D, Point2D] }
> = {
  full: {
    label: 'Intero campo',
    dst: [
      { x: 2, y: 3 },
      { x: 98, y: 3 },
      { x: 98, y: 97 },
      { x: 2, y: 97 },
    ],
  },
  left_half: {
    label: 'Metà sinistra',
    dst: [
      { x: 2, y: 3 },
      { x: 50, y: 3 },
      { x: 50, y: 97 },
      { x: 2, y: 97 },
    ],
  },
  right_half: {
    label: 'Metà destra',
    dst: [
      { x: 50, y: 3 },
      { x: 98, y: 3 },
      { x: 98, y: 97 },
      { x: 50, y: 97 },
    ],
  },
  penalty_left: {
    label: 'Area rigore sx',
    dst: [
      { x: 2, y: 20.3 },
      { x: 17.2, y: 20.3 },
      { x: 17.2, y: 79.7 },
      { x: 2, y: 79.7 },
    ],
  },
};

const CORNER_NAMES = ['1. Alto-Sx', '2. Alto-Dx', '3. Basso-Dx', '4. Basso-Sx'];

const QUICK_PHASES = [
  { label: 'Costruzione', area: 'TATTICA' as AnalysisArea },
  { label: 'Progressione', area: 'TATTICA' as AnalysisArea },
  { label: 'Pressing', area: 'TATTICA' as AnalysisArea },
  { label: 'Transizione +', area: 'TATTICA' as AnalysisArea },
  { label: 'Transizione -', area: 'TATTICA' as AnalysisArea },
  { label: 'Tiro / Rifinitura', area: 'TECNICA' as AnalysisArea },
  { label: 'Palla inattiva', area: 'TATTICA' as AnalysisArea },
  {
    label: 'Comportamento osservabile',
    area: 'PSICOLOGICA_OSSERVABILE' as AnalysisArea,
  },
];

function formatTime(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VideoTagView: React.FC<VideoTagViewProps> = ({
  events,
  players,
  onAddEvent,
  onDeleteEvent,
  onOpenReplay,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string>('');
  const [videoMeta, setVideoMeta] = useState<{ w: number; h: number; dur: number } | null>(null);
  const [videoError, setVideoError] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentSec, setCurrentSec] = useState<number>(0);

  // Calibrazione 4 punti + tracking manuale -> campo 2D
  const [mode, setMode] = useState<InteractionMode>('view');
  const [calibPreset, setCalibPreset] = useState<CalibPreset>('full');
  const [calibPts, setCalibPts] = useState<Point2D[]>([]);
  const [markTeam, setMarkTeam] = useState<TeamSide | 'BALL'>('PROPRIA');
  const [manualMarks, setManualMarks] = useState<ManualTrackMark[]>([]);

  // Import tracking JSON reale (es. esportato da pitch-replay in locale)
  const [importedFrames, setImportedFrames] = useState<ImportedTrackFrame[]>([]);
  const [importedSource, setImportedSource] = useState<string>('');
  const [importError, setImportError] = useState<string>('');

  // Form tagging clip
  const [phase, setPhase] = useState<string>('Costruzione');
  const [area, setArea] = useState<AnalysisArea>('TATTICA');
  const [team, setTeam] = useState<TeamSide>('PROPRIA');
  const [epistemicType, setEpistemicType] = useState<EpistemicType>('FATTO');
  const [status, setStatus] = useState<DataStatus>('SIMULATO');
  const [playerId, setPlayerId] = useState<string>('');
  const [label, setLabel] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(6);
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, videoUrl]);

  const homography = useMemo(() => {
    if (calibPts.length !== 4) return null;
    const src = calibPts as [Point2D, Point2D, Point2D, Point2D];
    return computeHomography(src, CALIB_PRESETS[calibPreset].dst);
  }, [calibPts, calibPreset]);

  const activeImportedFrame = useMemo(() => {
    if (importedFrames.length === 0) return null;
    let best = importedFrames[0];
    let bestDiff = Math.abs(best.t - currentSec);
    for (let i = 1; i < importedFrames.length; i += 1) {
      const diff = Math.abs(importedFrames[i].t - currentSec);
      if (diff < bestDiff) {
        best = importedFrames[i];
        bestDiff = diff;
      }
    }
    return best;
  }, [importedFrames, currentSec]);

  const visibleMarks = useMemo(() => {
    // Mostra tutti i marker creati entro ±1.5s dal fotogramma corrente (o tutti se non c'è video)
    if (!videoUrl) return manualMarks;
    return manualMarks.filter((m) => Math.abs(m.t - currentSec) <= 1.5);
  }, [manualMarks, currentSec, videoUrl]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setVideoName(file.name);
    setVideoMeta(null);
    setVideoError('');
    setIsPlaying(false);
    setStatus('VERIFICATO');
    setCurrentSec(0);
    setCalibPts([]);
    setMode('view');
    setErrorMsg('');
    e.target.value = '';
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          frames?: ImportedTrackFrame[];
        };
        if (!Array.isArray(parsed.frames) || parsed.frames.length === 0) {
          setImportError(
            'Formato JSON non valido: atteso un oggetto con array "frames" non vuoto.',
          );
          return;
        }
        setImportedFrames(parsed.frames);
        setImportedSource(file.name);
      } catch {
        setImportError('Impossibile leggere il file JSON selezionato.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleVideoClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode === 'view' || !overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));

    if (mode === 'calibrate') {
      if (calibPts.length >= 4) return;
      const next = [...calibPts, { x, y }];
      setCalibPts(next);
      if (next.length === 4) {
        setMode('track');
      }
      return;
    }

    if (mode === 'track' && homography) {
      const mapped = applyHomography(homography, { x, y });
      if (!mapped) return;
      const nextMark: ManualTrackMark = {
        id: `MK-${Date.now()}`,
        t: Number(currentSec.toFixed(2)),
        team: markTeam,
        label:
          markTeam === 'BALL'
            ? 'Palla'
            : markTeam === 'PROPRIA'
              ? 'Propria'
              : 'Avversaria',
        videoX: x,
        videoY: y,
        pitchX: Math.max(0, Math.min(100, mapped.x)),
        pitchY: Math.max(0, Math.min(100, mapped.y)),
      };
      setManualMarks((prev) => [...prev, nextMark]);
    }
  };

  const handleExportManualTracking = () => {
    const grouped = new Map<number, ManualTrackMark[]>();
    for (const m of manualMarks) {
      const list = grouped.get(m.t) ?? [];
      list.push(m);
      grouped.set(m.t, list);
    }
    const frames = Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([t, items]) => {
        const ballItem = items.find((i) => i.team === 'BALL');
        return {
          t,
          players: items
            .filter((i) => i.team !== 'BALL')
            .map((i, idx) => ({
              id: `M-${idx + 1}`,
              team: i.team,
              x: Number(i.pitchX.toFixed(2)),
              y: Number(i.pitchY.toFixed(2)),
            })),
          ...(ballItem
            ? {
                ball: {
                  x: Number(ballItem.pitchX.toFixed(2)),
                  y: Number(ballItem.pitchY.toFixed(2)),
                },
              }
            : {}),
        };
      });

    const payload = {
      source: videoName || 'manual-tracking',
      calibrationPreset: calibPreset,
      status: videoName ? 'VERIFICATO' : 'SIMULATO',
      exportedAt: new Date().toISOString(),
      frames,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tracking-manuale-2d.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTogglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch((err) => {
        setVideoError(`Riproduzione bloccata dal browser: ${String(err)}`);
      });
    } else {
      v.pause();
    }
  };

  const handleStep = (deltaSec: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.pause();
    const maxDur = Number.isFinite(v.duration) ? v.duration : 9999;
    const next = Math.max(0, Math.min(maxDur, v.currentTime + deltaSec));
    v.currentTime = next;
    setCurrentSec(next);
  };

  const handleJump = (sec: number) => {
    setCurrentSec(sec);
    if (videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) {
      setErrorMsg('Inserisci una breve descrizione della clip o evento.');
      return;
    }
    if (endSec < startSec) {
      setErrorMsg('Il timestamp finale deve essere maggiore o uguale a quello iniziale.');
      return;
    }
    setErrorMsg('');
    const nextNum = events.length + 1;
    const sourceLabel = videoName
      ? `Video locale ${videoName} ${formatTime(startSec)}–${formatTime(endSec)}`
      : `Clip demo SIMULATO ${formatTime(startSec)}–${formatTime(endSec)}`;

    onAddEvent({
      id: `EV-${String(nextNum).padStart(3, '0')}`,
      phase,
      label: label.trim(),
      team,
      startSec,
      endSec,
      epistemicType,
      source: sourceLabel,
      status: videoName ? status : 'SIMULATO',
      playerId: playerId || undefined,
      zone: undefined,
      note: note.trim(),
      area,
    });
    setLabel('');
    setNote('');
  };

  const teamPlayers = players.filter((p) => p.team === team);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            R3 · Video Analysis · Caricamento locale nel browser (nessun upload esterno)
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Player, tracking 2D e clip
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            Apri video locale (MP4)
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0">
            <FileJson className="w-3.5 h-3.5" />
            Importa tracking JSON
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Chiarimento onesto: perché non appare tracking automatico in browser */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-950 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-semibold">
            Nota tecnica: il tracking automatico non gira nel browser
          </p>
          <p className="text-amber-900 leading-relaxed">
            L’estrazione automatica dei 22 giocatori e del pallone viene eseguita in locale su
            Windows tramite <span className="font-mono">pitch-replay</span> (Python):{' '}
            <code className="font-mono bg-amber-100 px-1 py-0.5 rounded">
              python -m match_analysis.replay video data/video/estratto.mp4
            </code>
            . Qui nel browser puoi riprodurre il video, <strong>calibrare 4 punti del campo</strong>{' '}
            per proiettare i giocatori sul campo 2D qui sotto, oppure importare il JSON di tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenReplay}
          className="px-3 py-1.5 text-xs font-semibold text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          Apri demo Replay 2D
        </button>
      </div>

      {importError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 text-xs text-red-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{importError}</span>
        </div>
      )}

      {/* Player + Campo 2D sincronizzato affiancati */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Player video con overlay interattivo */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('view')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'view'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Guarda
              </button>
              <button
                type="button"
                disabled={!videoUrl || Boolean(videoError)}
                onClick={() => setMode('calibrate')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-40 ${
                  mode === 'calibrate'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Calibra campo ({calibPts.length}/4)
              </button>
              <button
                type="button"
                disabled={!videoUrl || !homography}
                onClick={() => setMode('track')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-40 ${
                  mode === 'track'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Segna sul campo
              </button>
            </div>

            {mode === 'calibrate' && (
              <select
                value={calibPreset}
                onChange={(e) => setCalibPreset(e.target.value as CalibPreset)}
                aria-label="Porzione di campo da calibrare"
                className="px-2 py-1 text-xs border border-slate-200 rounded-md bg-white"
              >
                {(Object.keys(CALIB_PRESETS) as CalibPreset[]).map((key) => (
                  <option key={key} value={key}>
                    {CALIB_PRESETS[key].label}
                  </option>
                ))}
              </select>
            )}

            {mode === 'track' && (
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                {(
                  [
                    { id: 'PROPRIA', label: 'Propria' },
                    { id: 'AVVERSARIA', label: 'Avversaria' },
                    { id: 'BALL', label: 'Palla' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMarkTeam(item.id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      markTeam === item.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {videoUrl ? (
            <div className="relative bg-slate-950 min-h-[260px] flex items-center justify-center">
              <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                preload="metadata"
                controls={mode === 'view'}
                onLoadedMetadata={(e) => {
                  const el = e.currentTarget;
                  setVideoMeta({
                    w: el.videoWidth,
                    h: el.videoHeight,
                    dur: el.duration,
                  });
                  el.playbackRate = playbackRate;
                  setVideoError('');
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
                onError={() => {
                  setVideoError(
                    'Il browser non riesce a decodificare questo file video (spesso accade con codec H.265/HEVC o container non supportati). Convertilo in MP4 H.264 (es. con HandBrake o VLC) oppure elaboralo in locale con Python pitch-replay.',
                  );
                }}
                className="w-full max-h-[420px] block object-contain bg-black"
              />

              {/* Overlay cliccabile per calibrazione 4 punti o tracking manuale */}
              {mode !== 'view' && !videoError && (
                <div
                  ref={overlayRef}
                  onClick={handleVideoClick}
                  className="absolute inset-0 cursor-crosshair"
                  role="button"
                  tabIndex={0}
                  aria-label="Area interattiva sopra il video per calibrazione o tracking manuale"
                >
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                    {calibPts.length >= 2 && (
                      <polyline
                        fill="none"
                        stroke="#FACC15"
                        strokeWidth="0.6"
                        points={[...calibPts, ...(calibPts.length === 4 ? [calibPts[0]] : [])]
                          .map((p) => `${p.x},${p.y}`)
                          .join(' ')}
                      />
                    )}
                    {calibPts.map((p, idx) => (
                      <g key={idx}>
                        <circle cx={p.x} cy={p.y} r="1.4" fill="#FACC15" stroke="#0F172A" strokeWidth="0.3" />
                      </g>
                    ))}
                    {visibleMarks.map((m) => (
                      <circle
                        key={m.id}
                        cx={m.videoX}
                        cy={m.videoY}
                        r="1.3"
                        fill={
                          m.team === 'BALL'
                            ? '#FFFFFF'
                            : m.team === 'PROPRIA'
                              ? '#2563EB'
                              : '#DC2626'
                        }
                        stroke="#0F172A"
                        strokeWidth="0.35"
                      />
                    ))}
                  </svg>
                </div>
              )}

              {videoError && (
                <div className="absolute inset-0 bg-slate-900/95 flex items-center justify-center p-6 text-center">
                  <div className="max-w-md space-y-2 text-white">
                    <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                    <p className="text-sm font-semibold">Video non riproducibile nel browser</p>
                    <p className="text-xs text-slate-300 leading-relaxed">{videoError}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-20 bg-slate-50 text-center">
              <Film className="w-9 h-9 text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-800">
                Nessun video caricato in questa sessione
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-md leading-relaxed">
                Apri un estratto locale MP4 H.264 (10–30 s senza stacchi). Il file resta sul tuo PC
                e non viene mai inviato al server.
              </p>
            </div>
          )}

          {/* Istruzione contestuale calibrazione / tracking */}
          {videoUrl && !videoError && mode !== 'view' && (
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                {mode === 'calibrate'
                  ? calibPts.length < 4
                    ? `Clicca sul video il vertice: ${CORNER_NAMES[calibPts.length]} (${CALIB_PRESETS[calibPreset].label})`
                    : 'Calibrazione completata. Passa a "Segna sul campo".'
                  : `Clicca su un giocatore (${markTeam === 'BALL' ? 'Palla' : markTeam === 'PROPRIA' ? 'Propria' : 'Avversaria'}) per proiettarlo nel campo 2D qui a destra.`}
              </span>
              {calibPts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCalibPts([]);
                    setMode('calibrate');
                  }}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900 underline whitespace-nowrap"
                >
                  Azzera punti
                </button>
              )}
            </div>
          )}

          {/* Controlli rapidi frame-by-frame */}
          <div className="px-4 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!videoUrl}
                onClick={() => handleStep(-1)}
                title="-1 secondo"
                className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={!videoUrl}
                onClick={() => handleStep(-1 / 25)}
                className="px-2 py-1 border border-slate-200 rounded-md font-mono text-[11px] hover:bg-slate-50 disabled:opacity-40"
              >
                -1f
              </button>
              <button
                type="button"
                disabled={!videoUrl}
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-md disabled:opacity-40"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pausa' : 'Play'}
              </button>
              <button
                type="button"
                disabled={!videoUrl}
                onClick={() => handleStep(1 / 25)}
                className="px-2 py-1 border border-slate-200 rounded-md font-mono text-[11px] hover:bg-slate-50 disabled:opacity-40"
              >
                +1f
              </button>
              <button
                type="button"
                disabled={!videoUrl}
                onClick={() => handleStep(1)}
                title="+1 secondo"
                className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                aria-label="Velocità riproduzione"
                className="ml-1 px-1.5 py-1 border border-slate-200 rounded-md bg-white font-mono text-[11px]"
              >
                <option value={0.25}>0.25×</option>
                <option value={0.5}>0.5×</option>
                <option value={1}>1×</option>
                <option value={2}>2×</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
              {videoMeta && (
                <span className="text-slate-500">
                  {videoMeta.w}×{videoMeta.h} · {formatTime(videoMeta.dur)}
                </span>
              )}
              <span>{formatTime(currentSec)}</span>
              <button
                type="button"
                onClick={() => setStartSec(Math.floor(currentSec))}
                className="font-sans font-medium text-teal-700 hover:text-teal-900"
              >
                Segna Inizio
              </button>
              <button
                type="button"
                onClick={() => setEndSec(Math.max(startSec, Math.ceil(currentSec)))}
                className="font-sans font-medium text-teal-700 hover:text-teal-900"
              >
                Segna Fine
              </button>
            </div>
          </div>
        </section>

        {/* Campo 2D sincronizzato al video */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Campo 2D sincronizzato
              </h2>
              <p className="text-[11px] text-slate-500">
                {importedSource
                  ? `Sorgente: ${importedSource} (${importedFrames.length} frame)`
                  : homography
                    ? `Calibrato (${CALIB_PRESETS[calibPreset].label}) · ${manualMarks.length} punti segnati`
                    : 'In attesa di calibrazione 4 punti o JSON pitch-replay'}
              </p>
            </div>

            {manualMarks.length > 0 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleExportManualTracking}
                  title="Esporta tracking manuale JSON"
                  className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-md"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setManualMarks([])}
                  title="Azzera punti segnati"
                  className="p-1.5 text-slate-600 hover:text-red-700 border border-slate-200 rounded-md"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="p-3 bg-[#0F241C]">
            <svg
              viewBox="0 0 1050 680"
              className="w-full h-auto block rounded-md"
              role="img"
              aria-label="Campo 2D sincronizzato con il video"
            >
              <rect x="0" y="0" width="1050" height="680" fill="#185C37" />
              <g fill="none" stroke="rgba(255,255,255,0.68)" strokeWidth="3">
                <rect x="20" y="20" width="1010" height="640" />
                <line x1="525" y1="20" x2="525" y2="660" />
                <circle cx="525" cy="340" r="88" />
                <rect x="20" y="138" width="160" height="404" />
                <rect x="870" y="138" width="160" height="404" />
              </g>

              {/* Zona calibrata evidenziata */}
              {homography && (
                <polygon
                  points={CALIB_PRESETS[calibPreset].dst
                    .map((p) => `${p.x * 10.5},${p.y * 6.8}`)
                    .join(' ')}
                  fill="rgba(250,204,21,0.10)"
                  stroke="#FACC15"
                  strokeWidth="3"
                  strokeDasharray="10 8"
                />
              )}

              {/* Frame importati da pitch-replay JSON */}
              {activeImportedFrame?.players.map((p) => {
                const fill =
                  p.team === 'PROPRIA' || p.team === 'HOME'
                    ? '#1D4ED8'
                    : p.team === 'AVVERSARIA' || p.team === 'AWAY'
                      ? '#B91C1C'
                      : '#64748B';
                return (
                  <g key={p.id} transform={`translate(${p.x * 10.5}, ${p.y * 6.8})`}>
                    <circle r="16" fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
                    {p.jersey !== undefined && (
                      <text
                        textAnchor="middle"
                        dy="5"
                        fill="#FFFFFF"
                        fontSize="12"
                        fontWeight="700"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {p.jersey}
                      </text>
                    )}
                  </g>
                );
              })}

              {activeImportedFrame?.ball && (
                <circle
                  cx={activeImportedFrame.ball.x * 10.5}
                  cy={activeImportedFrame.ball.y * 6.8}
                  r="8"
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="2.5"
                />
              )}

              {/* Punti segnati manualmente tramite omografia */}
              {visibleMarks.map((m) => (
                <g key={m.id} transform={`translate(${m.pitchX * 10.5}, ${m.pitchY * 6.8})`}>
                  <circle
                    r={m.team === 'BALL' ? 9 : 16}
                    fill={
                      m.team === 'BALL'
                        ? '#FFFFFF'
                        : m.team === 'PROPRIA'
                          ? '#2563EB'
                          : '#DC2626'
                    }
                    stroke="#FACC15"
                    strokeWidth="3"
                  />
                </g>
              ))}
            </svg>
          </div>

          <div className="px-4 py-3 border-t border-slate-200 text-xs text-slate-600">
            {activeImportedFrame ? (
              <p>
                Tracking reale sincronizzato a{' '}
                <span className="font-mono tabular-nums">{formatTime(activeImportedFrame.t)}</span>{' '}
                ({activeImportedFrame.players.length} giocatori rilevati).
              </p>
            ) : homography ? (
              <p>
                {manualMarks.length === 0
                  ? 'Calibrazione pronta: clicca su "Segna sul campo" e poi clicca i giocatori nel video.'
                  : `${visibleMarks.length} di ${manualMarks.length} punti visibili intorno a ${formatTime(currentSec)} (±1.5 s).`}
              </p>
            ) : (
              <p>
                Carica un MP4 e premi <strong>Calibra campo</strong> (4 clic sui vertici del campo)
                per attivare la proiezione 2D manuale, oppure usa{' '}
                <strong>Importa tracking JSON</strong>.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Form tagging rapido clip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Nuovo tag clip</h2>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {QUICK_PHASES.map((qp) => (
            <button
              key={qp.label}
              type="button"
              onClick={() => {
                setPhase(qp.label);
                setArea(qp.area);
              }}
              className={`px-2.5 py-1 text-xs rounded-md border transition-colors whitespace-nowrap ${
                phase === qp.label
                  ? 'bg-slate-900 text-white border-slate-900 font-medium'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {qp.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-600">Squadra</span>
            <select
              value={team}
              onChange={(e) => {
                setTeam(e.target.value as TeamSide);
                setPlayerId('');
              }}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="PROPRIA">Propria squadra</option>
              <option value="AVVERSARIA">Avversaria</option>
            </select>
          </label>

          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-600">Classificazione</span>
            <select
              value={epistemicType}
              onChange={(e) => setEpistemicType(e.target.value as EpistemicType)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="FATTO">FATTO</option>
              <option value="MISURA">MISURA</option>
              <option value="INFERENZA">INFERENZA</option>
              <option value="RACCOMANDAZIONE">RACCOMANDAZIONE</option>
            </select>
          </label>

          <label className="md:col-span-1 block">
            <span className="text-xs font-medium text-slate-600">Inizio (s)</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={startSec}
              onChange={(e) => setStartSec(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full px-2 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
            />
          </label>

          <label className="md:col-span-1 block">
            <span className="text-xs font-medium text-slate-600">Fine (s)</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={endSec}
              onChange={(e) => setEndSec(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full px-2 py-2 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
            />
          </label>

          <label className="md:col-span-2 block">
            <span className="text-xs font-medium text-slate-600">Giocatore</span>
            <select
              value={playerId}
              onChange={(e) => setPlayerId(e.target.value)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="">Squadra intera</option>
              {teamPlayers.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.jersey} {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="md:col-span-4 block">
            <span className="text-xs font-medium text-slate-600">Descrizione sintetica</span>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Es. Uscita su lato debole dopo scarico"
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>

          <label className="md:col-span-10 block">
            <span className="text-xs font-medium text-slate-600">Nota / evidenza osservata</span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                area === 'PSICOLOGICA_OSSERVABILE'
                  ? 'Descrivi solo comportamenti osservabili (gesti, postura, richiami), mai diagnosi.'
                  : 'Dettaglio tecnico-tattico collegato alla fonte.'
              }
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>

          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Salva clip
            </button>
          </div>
        </form>

        {errorMsg && <p className="mt-2 text-xs text-red-700 font-medium">{errorMsg}</p>}
      </section>

      {/* Elenco clip */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Clip salvate ({events.length})
          </h2>
          <span className="text-xs text-slate-500">
            Clicca «Vai» per posizionare il player locale
          </span>
        </div>

        {events.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            Nessuna clip salvata. Crea il primo tag dal modulo qui sopra.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-slate-700">{ev.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatTime(ev.startSec)}–{formatTime(ev.endSec)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.phase}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.epistemicType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{AREA_LABELS[ev.area]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{ev.status}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900">{ev.label}</p>
                  {ev.note && <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleJump(ev.startSec)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-teal-800 border border-slate-200 rounded-lg hover:bg-teal-50 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Vai
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(ev.id)}
                    aria-label={`Elimina clip ${ev.id}`}
                    className="inline-flex items-center justify-center p-1.5 text-slate-500 hover:text-red-700 border border-slate-200 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
