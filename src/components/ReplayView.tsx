import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Pause,
  Play,
  RotateCcw,
  ArrowLeftRight,
  SlidersHorizontal,
} from 'lucide-react';
import { BALL_KEYFRAMES, DEMO_DURATION_SEC } from '../data/demoData';
import { PlayerRef } from '../types';

interface ReplayViewProps {
  players: PlayerRef[];
  onUpdatePlayer: (player: PlayerRef) => void;
  onResetPlayers: () => void;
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

export const ReplayView: React.FC<ReplayViewProps> = ({
  players,
  onUpdatePlayer,
  onResetPlayers,
}) => {
  const [timeSec, setTimeSec] = useState(6.0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [showLanes, setShowLanes] = useState(true);
  const [showZones, setShowZones] = useState(false);
  const [showTrail, setShowTrail] = useState(true);
  const [selectedId, setSelectedId] = useState<string>(players[5]?.id ?? players[0]?.id ?? '');

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTimeSec((prev) => {
        const next = prev + dt * speed;
        if (next >= DEMO_DURATION_SEC) {
          setPlaying(false);
          return DEMO_DURATION_SEC;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  const t = timeSec / DEMO_DURATION_SEC;
  const ballPos = useMemo(() => interpolateBall(t), [t]);
  const selectedPlayer = useMemo(
    () => players.find((p) => p.id === selectedId) ?? players[0],
    [players, selectedId],
  );

  const playerPositions = useMemo(
    () =>
      players.map((p) => ({
        ...p,
        x: Math.max(2, Math.min(98, p.baseX + p.dx * t)),
        y: Math.max(4, Math.min(96, p.baseY + p.dy * t)),
      })),
    [players, t],
  );

  const trailPoints = useMemo(() => {
    const pts: string[] = [];
    const steps = 20;
    for (let i = 0; i <= steps; i += 1) {
      const sampleT = (i / steps) * t;
      const bp = interpolateBall(sampleT);
      pts.push(`${bp.x * 10.5},${bp.y * 6.8}`);
    }
    return pts.join(' ');
  }, [t]);

  const passingLanes = useMemo(() => {
    const own = playerPositions.filter((p) => p.team === 'PROPRIA');
    const byId = new Map(own.map((p) => [p.id, p]));
    const pairs: Array<[string, string]> = [
      ['p-1', 'p-3'],
      ['p-3', 'p-6'],
      ['p-6', 'p-7'],
      ['p-7', 'p-9'],
      ['p-9', 'p-10'],
    ];
    return pairs
      .map(([a, b]) => {
        const pa = byId.get(a);
        const pb = byId.get(b);
        return pa && pb ? { a: pa, b: pb } : null;
      })
      .filter((item): item is { a: (typeof own)[number]; b: (typeof own)[number] } => Boolean(item));
  }, [playerPositions]);

  const unverifiedCount = players.filter((p) => !p.verified).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            R1 · Replay 2D · Dati SIMULATO · Sorgente dimostrativa (30 s)
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Replay tattico e correzione identità
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="font-mono tabular-nums">
            {players.length - unverifiedCount}/{players.length} identità verificate
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onResetPlayers}
            className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            Ripristina tracking demo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Campo 2D */}
        <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-200">
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-700 mr-1.5 align-middle" />
                Propria squadra
              </span>
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-700 mr-1.5 align-middle" />
                Avversaria
              </span>
              <span>
                <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-amber-500 bg-white mr-1.5 align-middle" />
                Da verificare
              </span>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setShowLanes((v) => !v)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  showLanes
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Linee
              </button>
              <button
                type="button"
                onClick={() => setShowTrail((v) => !v)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  showTrail
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Scia palla
              </button>
              <button
                type="button"
                onClick={() => setShowZones((v) => !v)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  showZones
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Zone
              </button>
            </div>
          </div>

          <div className="p-4 bg-[#0F241C]">
            <svg
              viewBox="0 0 1050 680"
              className="w-full h-auto block select-none rounded-md"
              role="img"
              aria-label="Campo da calcio 2D con posizioni simulate dei giocatori"
            >
              {/* Fondo campo a fasce discrete */}
              <rect x="0" y="0" width="1050" height="680" fill="#185C37" />
              {Array.from({ length: 10 }).map((_, idx) =>
                idx % 2 === 0 ? (
                  <rect
                    key={idx}
                    x={idx * 105}
                    y="0"
                    width="105"
                    height="680"
                    fill="#1B663D"
                  />
                ) : null,
              )}

              {/* Zone tattiche opzionali */}
              {showZones && (
                <g stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" strokeDasharray="8 8">
                  <line x1="350" y1="0" x2="350" y2="680" />
                  <line x1="700" y1="0" x2="700" y2="680" />
                  <line x1="0" y1="138" x2="1050" y2="138" />
                  <line x1="0" y1="272" x2="1050" y2="272" />
                  <line x1="0" y1="408" x2="1050" y2="408" />
                  <line x1="0" y1="542" x2="1050" y2="542" />
                </g>
              )}

              {/* Linee regolamentari */}
              <g fill="none" stroke="rgba(255,255,255,0.72)" strokeWidth="2.5">
                <rect x="20" y="20" width="1010" height="640" />
                <line x1="525" y1="20" x2="525" y2="660" />
                <circle cx="525" cy="340" r="88" />
                <circle cx="525" cy="340" r="3" fill="rgba(255,255,255,0.8)" />
                {/* Area sinistra */}
                <rect x="20" y="138" width="160" height="404" />
                <rect x="20" y="248" width="54" height="184" />
                <circle cx="128" cy="340" r="3" fill="rgba(255,255,255,0.8)" />
                {/* Area destra */}
                <rect x="870" y="138" width="160" height="404" />
                <rect x="976" y="248" width="54" height="184" />
                <circle cx="922" cy="340" r="3" fill="rgba(255,255,255,0.8)" />
              </g>

              {/* Linee di passaggio */}
              {showLanes &&
                passingLanes.map(({ a, b }) => (
                  <line
                    key={`${a.id}-${b.id}`}
                    x1={a.x * 10.5}
                    y1={a.y * 6.8}
                    x2={b.x * 10.5}
                    y2={b.y * 6.8}
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="2.5"
                    strokeDasharray="6 6"
                  />
                ))}

              {/* Scia pallone */}
              {showTrail && trailPoints && (
                <polyline
                  fill="none"
                  stroke="#FDE047"
                  strokeWidth="3"
                  strokeOpacity="0.85"
                  points={trailPoints}
                />
              )}

              {/* Giocatori */}
              {playerPositions.map((p) => {
                const cx = p.x * 10.5;
                const cy = p.y * 6.8;
                const isSelected = p.id === selectedPlayer?.id;
                const fill = p.team === 'PROPRIA' ? '#1D4ED8' : '#B91C1C';
                return (
                  <g
                    key={p.id}
                    transform={`translate(${cx}, ${cy})`}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(p.id)}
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

              {/* Pallone */}
              <g transform={`translate(${ballPos.x * 10.5}, ${ballPos.y * 6.8})`}>
                <circle r="8" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
              </g>
            </svg>
          </div>

          {/* Controlli timeline */}
          <div className="px-4 py-3 border-t border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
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
                className="inline-flex items-center justify-center p-2 text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-xs text-slate-700 tabular-nums px-1">
                {formatSec(timeSec)} / {formatSec(DEMO_DURATION_SEC)}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={DEMO_DURATION_SEC}
              step={0.1}
              value={timeSec}
              onChange={(e) => setTimeSec(parseFloat(e.target.value))}
              aria-label="Posizione timeline replay"
              className="flex-1 accent-teal-700 h-1.5 cursor-pointer"
            />

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg shrink-0">
              {[0.5, 1, 2].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSpeed(rate)}
                  className={`px-2 py-1 text-xs font-mono rounded-md transition-colors whitespace-nowrap ${
                    speed === rate
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {rate}×
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Pannello correzione identità e squadre */}
        <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                Correzione track selezionata
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Clicca un giocatore sul campo per riassegnare numero, ruolo o squadra.
              </p>
            </div>
          </div>

          {selectedPlayer && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-500">
                  Track {selectedPlayer.trackId}
                </span>
                <span
                  className={`font-medium ${
                    selectedPlayer.verified ? 'text-teal-700' : 'text-amber-700'
                  }`}
                >
                  {selectedPlayer.verified ? 'Verificato' : 'Da verificare'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="col-span-1 block">
                  <span className="text-xs font-medium text-slate-600">Numero</span>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={selectedPlayer.jersey}
                    onChange={(e) =>
                      onUpdatePlayer({
                        ...selectedPlayer,
                        jersey: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                      })
                    }
                    className="mt-1 w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </label>
                <label className="col-span-2 block">
                  <span className="text-xs font-medium text-slate-600">Etichetta / Nome</span>
                  <input
                    type="text"
                    value={selectedPlayer.name}
                    onChange={(e) =>
                      onUpdatePlayer({ ...selectedPlayer, name: e.target.value })
                    }
                    className="mt-1 w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-600">Ruolo</span>
                <select
                  value={selectedPlayer.role}
                  onChange={(e) =>
                    onUpdatePlayer({ ...selectedPlayer, role: e.target.value })
                  }
                  className="mt-1 w-full px-2.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  {['POR', 'TD', 'DC', 'TS', 'MED', 'CC', 'ED', 'ES', 'AD', 'AS', 'ATT'].map(
                    (role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePlayer({
                      ...selectedPlayer,
                      team: selectedPlayer.team === 'PROPRIA' ? 'AVVERSARIA' : 'PROPRIA',
                    })
                  }
                  className="inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-800 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Sposta in{' '}
                  {selectedPlayer.team === 'PROPRIA' ? 'Avversaria' : 'Propria squadra'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePlayer({
                      ...selectedPlayer,
                      verified: !selectedPlayer.verified,
                    })
                  }
                  className={`inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg transition-colors ${
                    selectedPlayer.verified
                      ? 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                      : 'text-white bg-teal-700 hover:bg-teal-800'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {selectedPlayer.verified
                    ? 'Segna come da verificare'
                    : 'Conferma identità track'}
                </button>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-600 space-y-1.5">
            <p className="font-medium text-slate-800">Esecuzione su video reale (locale)</p>
            <p className="leading-relaxed">
              Questa anteprima mostra una sequenza <span className="font-mono">SIMULATO</span>.
              Per estrarre le tracce da un MP4 reale (10–30 s senza stacchi) usa in locale:
            </p>
            <code className="block px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-md font-mono text-[11px] text-slate-800 overflow-x-auto">
              python -m match_analysis.replay video data/video/estratto.mp4
            </code>
          </div>
        </aside>
      </div>
    </div>
  );
};
