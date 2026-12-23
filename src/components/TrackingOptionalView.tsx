import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  FileJson,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { BALL_KEYFRAMES, DEMO_DURATION_SEC } from '../data/demoData';
import { PlayerRef } from '../types';
import { PitchMarkings } from './TacticalPitchSvg';

interface TrackingOptionalViewProps {
  players: PlayerRef[];
  onUpdatePlayer: (player: PlayerRef) => void;
  onResetPlayers: () => void;
}

type ImportedTeamOverride = 'HOME' | 'AWAY' | 'EXCLUDE';

interface ImportedTrackPlayer {
  id: string;
  team: 'PROPRIA' | 'AVVERSARIA' | 'HOME' | 'AWAY' | 'REFEREE' | 'UNKNOWN';
  x: number;
  y: number;
  jersey?: number;
  observed?: boolean;
}

interface ImportedTrackFrame {
  t: number;
  players: ImportedTrackPlayer[];
  ball?: { x: number; y: number };
}

function interpolateBall(t: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, t));
  for (let i = 0; i < BALL_KEYFRAMES.length - 1; i += 1) {
    const a = BALL_KEYFRAMES[i];
    const b = BALL_KEYFRAMES[i + 1];
    if (clamped >= a.t && clamped <= b.t) {
      const localT = (clamped - a.t) / (b.t - a.t || 1);
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
      };
    }
  }
  return BALL_KEYFRAMES[BALL_KEYFRAMES.length - 1];
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TrackingOptionalView: React.FC<TrackingOptionalViewProps> = ({
  players,
  onUpdatePlayer,
  onResetPlayers,
}) => {
  const [importedFrames, setImportedFrames] = useState<ImportedTrackFrame[]>([]);
  const [importedSource, setImportedSource] = useState<string>('');
  const [importError, setImportError] = useState<string>('');
  const [swapTeams, setSwapTeams] = useState<boolean>(false);
  const [trackOverrides, setTrackOverrides] = useState<Record<string, ImportedTeamOverride>>({});
  const [selectedImportedId, setSelectedImportedId] = useState<string | null>(null);

  const [timeSec, setTimeSec] = useState(6.0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [selectedDemoId, setSelectedDemoId] = useState<string>(players[5]?.id ?? players[0]?.id ?? '');

  const usingReal = importedFrames.length > 0;
  const maxDuration = useMemo(() => {
    if (usingReal) {
      const lastT = importedFrames[importedFrames.length - 1].t;
      const firstT = importedFrames[0].t;
      return Math.max(1, lastT - firstT);
    }
    return DEMO_DURATION_SEC;
  }, [importedFrames, usingReal]);

  const baseTime = usingReal ? importedFrames[0].t : 0;

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTimeSec((prev) => {
        const next = prev + dt * speed;
        if (next >= maxDuration) {
          setPlaying(false);
          return maxDuration;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, maxDuration]);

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
          setImportError('File JSON non valido: manca l’array "frames".');
          return;
        }
        setImportedFrames(parsed.frames);
        setImportedSource(file.name);
        setSwapTeams(false);
        setTrackOverrides({});
        setSelectedImportedId(null);
        setPlaying(false);
        setTimeSec(0);
      } catch {
        setImportError('Impossibile leggere il file JSON selezionato.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const resolveImportedTeam = (p: ImportedTrackPlayer): 'HOME' | 'AWAY' | 'EXCLUDE' | 'UNKNOWN' => {
    const override = trackOverrides[p.id];
    if (override) return override;
    if (p.team === 'REFEREE') return 'EXCLUDE';
    const isHome = p.team === 'HOME' || p.team === 'PROPRIA';
    const isAway = p.team === 'AWAY' || p.team === 'AVVERSARIA';
    if (!isHome && !isAway) return 'UNKNOWN';
    if (swapTeams) return isHome ? 'AWAY' : 'HOME';
    return isHome ? 'HOME' : 'AWAY';
  };

  const activeImportedFrame = useMemo(() => {
    if (!usingReal) return null;
    const targetT = baseTime + timeSec;
    let best = importedFrames[0];
    let bestDiff = Math.abs(best.t - targetT);
    for (let i = 1; i < importedFrames.length; i += 1) {
      const diff = Math.abs(importedFrames[i].t - targetT);
      if (diff < bestDiff) {
        best = importedFrames[i];
        bestDiff = diff;
      }
    }
    return best;
  }, [usingReal, importedFrames, baseTime, timeSec]);

  const tDemo = timeSec / DEMO_DURATION_SEC;
  const demoBall = useMemo(() => interpolateBall(tDemo), [tDemo]);
  const demoPlayers = useMemo(
    () =>
      players.map((p) => ({
        ...p,
        x: Math.max(2, Math.min(98, p.baseX + p.dx * tDemo)),
        y: Math.max(4, Math.min(96, p.baseY + p.dy * tDemo)),
      })),
    [players, tDemo],
  );
  const selectedDemoPlayer = useMemo(
    () => players.find((p) => p.id === selectedDemoId) ?? players[0],
    [players, selectedDemoId],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            05 · Modulo opzionale · Per riprese con camera tattica larga fissa
          </p>
          <h1 className="mt-1 text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Tracking 2D (pitch-replay / Google Colab)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md cursor-pointer transition-colors whitespace-nowrap">
            <FileJson className="w-3.5 h-3.5" />
            Importa tracking_web.json
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
          {usingReal && (
            <button
              type="button"
              onClick={() => {
                setImportedFrames([]);
                setImportedSource('');
                setTimeSec(6);
                setPlaying(false);
              }}
              className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
            >
              Torna a demo
            </button>
          )}
        </div>
      </div>

      {/* Nota chiara: quando usarlo */}
      <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed space-y-1.5">
        <p className="font-semibold text-slate-900 dark:text-white">
          Quando conviene attivare questo modulo
        </p>
        <p>
          È del tutto <strong>opzionale</strong>: non serve per fare video analisi, schede squadra,
          profilo allenatore e report. Usalo solo quando hai una <strong>camera alta e larga</strong>{' '}
          (o una clip continua di 10–25 s senza stacchi) e vuoi estrarre il 2D automatico tramite{' '}
          <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">
            notebooks/colab_extract.ipynb
          </code>{' '}
          (GPU gratuita su Google Colab) oppure in locale con{' '}
          <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded">
            py -m match_analysis.export_web build/tracking
          </code>
          .
        </p>
      </div>

      {importError && (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl px-4 py-2.5 text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{importError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        <section className="xl:col-span-8 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {usingReal
                ? `Tracking reale importato: ${importedSource} (${importedFrames.length} frame)`
                : 'Sequenza dimostrativa (SIMULATO)'}
            </span>
            {usingReal && (
              <button
                type="button"
                onClick={() => setSwapTeams((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 font-medium border rounded-md transition-colors ${
                  swapTeams
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ArrowLeftRight className="w-3 h-3" />
                Inverti Home ↔ Away
              </button>
            )}
          </div>

          <div className="p-4 bg-[#0F241C]">
            <svg viewBox="0 0 1050 680" className="w-full h-auto block rounded-md" role="img" aria-label="Campo 2D">
              <PitchMarkings />

              {usingReal && activeImportedFrame ? (
                <>
                  {activeImportedFrame.players.map((p) => {
                    const resolved = resolveImportedTeam(p);
                    if (resolved === 'EXCLUDE') return null;
                    const fill =
                      resolved === 'HOME'
                        ? '#1D4ED8'
                        : resolved === 'AWAY'
                          ? '#B91C1C'
                          : '#64748B';
                    const isSelected = selectedImportedId === p.id;
                    return (
                      <g
                        key={p.id}
                        transform={`translate(${p.x * 10.5}, ${p.y * 6.8})`}
                        className="cursor-pointer"
                        onClick={() => setSelectedImportedId(p.id)}
                      >
                        {isSelected && (
                          <circle r="24" fill="none" stroke="#FACC15" strokeWidth="3.5" />
                        )}
                        <circle r="17" fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
                        <text
                          textAnchor="middle"
                          dy="5"
                          fill="#FFFFFF"
                          fontSize="12"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {p.jersey !== undefined ? p.jersey : p.id}
                        </text>
                      </g>
                    );
                  })}
                  {activeImportedFrame.ball && (
                    <circle
                      cx={activeImportedFrame.ball.x * 10.5}
                      cy={activeImportedFrame.ball.y * 6.8}
                      r="8"
                      fill="#FFFFFF"
                      stroke="#0F172A"
                      strokeWidth="2.5"
                    />
                  )}
                </>
              ) : (
                <>
                  {demoPlayers.map((p) => {
                    const isSelected = p.id === selectedDemoPlayer?.id;
                    const fill = p.team === 'PROPRIA' ? '#1D4ED8' : '#B91C1C';
                    return (
                      <g
                        key={p.id}
                        transform={`translate(${p.x * 10.5}, ${p.y * 6.8})`}
                        className="cursor-pointer"
                        onClick={() => setSelectedDemoId(p.id)}
                      >
                        {isSelected && (
                          <circle r="24" fill="none" stroke="#F8FAFC" strokeWidth="3" />
                        )}
                        <circle
                          r="17"
                          fill={fill}
                          stroke={p.verified ? '#FFFFFF' : '#F59E0B'}
                          strokeWidth={p.verified ? '2' : '3.5'}
                        />
                        <text
                          textAnchor="middle"
                          dy="5"
                          fill="#FFFFFF"
                          fontSize="13"
                          fontWeight="700"
                          fontFamily="IBM Plex Mono, monospace"
                        >
                          {p.jersey}
                        </text>
                      </g>
                    );
                  })}
                  <circle
                    cx={demoBall.x * 10.5}
                    cy={demoBall.y * 6.8}
                    r="8"
                    fill="#FFFFFF"
                    stroke="#0F172A"
                    strokeWidth="2.5"
                  />
                </>
              )}
            </svg>
          </div>

          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Pausa' : 'Avvia'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setTimeSec(0);
                }}
                aria-label="Riporta all'inizio"
                className="p-2 border border-slate-200 dark:border-slate-700 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                {formatSec(baseTime + timeSec)}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={maxDuration}
              step={0.1}
              value={timeSec}
              onChange={(e) => setTimeSec(parseFloat(e.target.value))}
              className="flex-1 accent-teal-600"
            />

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-md shrink-0">
              {[0.5, 1, 2].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSpeed(rate)}
                  className={`px-2 py-1 text-xs font-mono rounded ${
                    speed === rate
                      ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {rate}×
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Pannello correzione */}
        <aside className="xl:col-span-4 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              Correzione identità e squadra
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Clicca un pallino sul campo 2D per modificare squadra o escludere l’arbitro.
            </p>
          </div>

          {usingReal ? (
            selectedImportedId ? (
              <div className="space-y-3 text-xs">
                <p className="font-mono text-slate-700 dark:text-slate-300">
                  Traccia selezionata: #{selectedImportedId}
                </p>
                <div className="flex flex-col gap-2">
                  {(
                    [
                      { id: 'HOME', label: 'Assegna a Propria squadra' },
                      { id: 'AWAY', label: 'Assegna ad Avversaria' },
                      { id: 'EXCLUDE', label: 'Escludi (arbitro / errore)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setTrackOverrides((prev) => ({
                          ...prev,
                          [selectedImportedId]: opt.id,
                        }))
                      }
                      className={`px-3 py-2 text-xs font-medium border rounded-md text-left transition-colors ${
                        trackOverrides[selectedImportedId] === opt.id
                          ? 'bg-slate-900 dark:bg-teal-600 text-white border-slate-900 dark:border-teal-500'
                          : 'bg-white dark:bg-[#0B1120] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nessuna traccia selezionata: clicca un pallino sul campo per correggerlo.
              </p>
            )
          ) : (
            selectedDemoPlayer && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    Track {selectedDemoPlayer.trackId}
                  </span>
                  <span
                    className={
                      selectedDemoPlayer.verified
                        ? 'text-teal-700 dark:text-teal-400 font-medium'
                        : 'text-amber-700 dark:text-amber-400 font-medium'
                    }
                  >
                    {selectedDemoPlayer.verified ? 'Verificato' : 'Da verificare'}
                  </span>
                </div>
                <input
                  type="text"
                  value={selectedDemoPlayer.name}
                  onChange={(e) =>
                    onUpdatePlayer({ ...selectedDemoPlayer, name: e.target.value })
                  }
                  className="w-full px-2.5 py-2 bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md"
                />
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePlayer({
                        ...selectedDemoPlayer,
                        team:
                          selectedDemoPlayer.team === 'PROPRIA' ? 'AVVERSARIA' : 'PROPRIA',
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Cambia squadra
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePlayer({
                        ...selectedDemoPlayer,
                        verified: !selectedDemoPlayer.verified,
                      })
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-teal-700 hover:bg-teal-600 text-white rounded-md font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {selectedDemoPlayer.verified ? 'Segna da verificare' : 'Conferma identità'}
                  </button>
                  <button
                    type="button"
                    onClick={onResetPlayers}
                    className="text-[11px] text-slate-500 dark:text-slate-400 underline hover:text-slate-900 dark:hover:text-white pt-1 text-left"
                  >
                    Ripristina posizioni demo
                  </button>
                </div>
              </div>
            )
          )}
        </aside>
      </div>
    </div>
  );
};
