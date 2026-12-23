import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Download,
  Film,
  Pause,
  Play,
  Plus,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  DataStatus,
  EPISTEMIC_COLORS,
  EpistemicType,
  EventOutcome,
  EventTag,
  OUTCOME_LABELS,
  PlayerProfile,
  TeamSide,
} from '../types';

interface VideoTagViewProps {
  ownTeamName: string;
  opponentTeamName: string;
  events: EventTag[];
  playerProfiles: PlayerProfile[];
  onAddEvent: (event: EventTag) => void;
  onDeleteEvent: (id: string) => void;
  onOpenTracking: () => void;
}

const QUICK_PHASES: Array<{
  key: string;
  label: string;
  area: AnalysisArea;
}> = [
  { key: '1', label: 'Costruzione', area: 'TATTICA' },
  { key: '2', label: 'Progressione', area: 'TATTICA' },
  { key: '3', label: 'Pressing', area: 'TATTICA' },
  { key: '4', label: 'Transizione +', area: 'TATTICA' },
  { key: '5', label: 'Transizione -', area: 'TATTICA' },
  { key: '6', label: 'Tiro / Rifinitura', area: 'TECNICA' },
  { key: '7', label: 'Palla inattiva', area: 'TATTICA' },
  { key: '8', label: 'Comportamento osservabile', area: 'PSICOLOGICA_OSSERVABILE' },
];

const PITCH_ZONES: string[] = [
  '1/3 dif · Sinistra',
  'Centrocampo · Sinistra',
  '1/3 off · Sinistra',
  '1/3 dif · Centro',
  'Centrocampo · Centro',
  '1/3 off · Centro',
  '1/3 dif · Destra',
  'Centrocampo · Destra',
  '1/3 off · Destra',
];

function formatTime(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VideoTagView: React.FC<VideoTagViewProps> = ({
  ownTeamName,
  opponentTeamName,
  events,
  playerProfiles,
  onAddEvent,
  onDeleteEvent,
  onOpenTracking,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string>('');
  const [videoMeta, setVideoMeta] = useState<{ w: number; h: number; dur: number } | null>(null);
  const [videoError, setVideoError] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentSec, setCurrentSec] = useState<number>(0);

  // Stato guidato nuovo tag clip
  const [phase, setPhase] = useState<string>('Costruzione');
  const [area, setArea] = useState<AnalysisArea>('TATTICA');
  const [outcome, setOutcome] = useState<EventOutcome>('POSITIVO');
  const [team, setTeam] = useState<TeamSide>('PROPRIA');
  const [epistemicType, setEpistemicType] = useState<EpistemicType>('FATTO');
  const [zone, setZone] = useState<string>('1/3 dif · Centro');
  const [playerId, setPlayerId] = useState<string>('');
  const [startSec, setStartSec] = useState<number>(0);
  const [endSec, setEndSec] = useState<number>(6);
  const [label, setLabel] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Filtri playlist
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [teamFilter, setTeamFilter] = useState<'ALL' | TeamSide>('ALL');
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | EventOutcome>('ALL');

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

  // Scorciatoie da tastiera professionali (attive fuori da input/textarea/select)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const v = videoRef.current;
      if (e.code === 'Space' && v && videoUrl) {
        e.preventDefault();
        if (v.paused) {
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      } else if (e.key === 'ArrowLeft' && v && videoUrl) {
        e.preventDefault();
        v.currentTime = Math.max(0, v.currentTime - 2);
      } else if (e.key === 'ArrowRight' && v && videoUrl) {
        e.preventDefault();
        const max = Number.isFinite(v.duration) ? v.duration : 9999;
        v.currentTime = Math.min(max, v.currentTime + 2);
      } else if (e.key.toLowerCase() === 'i') {
        setStartSec(Math.floor(currentSec));
      } else if (e.key.toLowerCase() === 'o') {
        setEndSec(Math.max(startSec, Math.ceil(currentSec)));
      } else {
        const match = QUICK_PHASES.find((p) => p.key === e.key);
        if (match) {
          setPhase(match.label);
          setArea(match.area);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [videoUrl, currentSec, startSec]);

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
    setCurrentSec(0);
    e.target.value = '';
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
      setErrorMsg('Inserisci una breve descrizione della clip.');
      return;
    }
    if (endSec < startSec) {
      setErrorMsg('La fine deve essere maggiore o uguale all’inizio.');
      return;
    }
    setErrorMsg('');
    const nextStatus: DataStatus = videoName ? 'VERIFICATO' : 'SIMULATO';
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
      outcome,
      epistemicType,
      source: sourceLabel,
      status: nextStatus,
      playerId: playerId || undefined,
      zone,
      note: note.trim(),
      area,
    });
    setLabel('');
    setNote('');
  };

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (teamFilter !== 'ALL' && ev.team !== teamFilter) return false;
      if (outcomeFilter !== 'ALL' && ev.outcome !== outcomeFilter) return false;
      if (
        q &&
        !`${ev.id} ${ev.phase} ${ev.label} ${ev.note} ${ev.zone ?? ''} ${ev.source}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, searchQuery, teamFilter, outcomeFilter]);

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Inizio_s',
      'Fine_s',
      'Squadra',
      'Fase',
      'Esito',
      'Area',
      'Zona',
      'Classe',
      'Stato',
      'Descrizione',
      'Nota',
      'Fonte',
    ];
    const esc = (v: string | number | undefined) =>
      `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredEvents.map((ev) =>
      [
        ev.id,
        ev.startSec.toFixed(1),
        ev.endSec.toFixed(1),
        ev.team,
        ev.phase,
        ev.outcome,
        AREA_LABELS[ev.area],
        ev.zone ?? '',
        ev.epistemicType,
        ev.status,
        ev.label,
        ev.note,
        ev.source,
      ]
        .map(esc)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playlist-clip-match-analysis.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), events: filteredEvents }, null, 2)],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playlist-clip-match-analysis.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const teamPlayers = playerProfiles.filter((p) => p.team === team);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            02 · Video analisi guidata · Nessuna calibrazione richiesta · Elaborazione locale nel browser
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Player professionale, tagging guidato e playlist
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            Apri video (MP4)
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={onOpenTracking}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Camera larga? Tracking 2D
          </button>
        </div>
      </div>

      {/* Player + Tagging guidato passo passo */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Player video */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          {videoUrl ? (
            <div className="relative bg-black min-h-[280px] flex items-center justify-center">
              <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                preload="metadata"
                controls
                onLoadedMetadata={(e) => {
                  const el = e.currentTarget;
                  setVideoMeta({ w: el.videoWidth, h: el.videoHeight, dur: el.duration });
                  el.playbackRate = playbackRate;
                  setVideoError('');
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
                onError={() =>
                  setVideoError(
                    'Il browser non riesce a decodificare questo file (spesso accade con H.265/HEVC o container non MP4). Convertilo in MP4 H.264 con HandBrake o VLC.',
                  )
                }
                className="w-full max-h-[460px] block object-contain bg-black"
              />
              {videoError && (
                <div className="absolute inset-0 bg-slate-900/95 flex items-center justify-center p-6 text-center">
                  <div className="max-w-md space-y-2 text-white">
                    <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                    <p className="text-sm font-semibold">Formato video non supportato</p>
                    <p className="text-xs text-slate-300 leading-relaxed">{videoError}</p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-20 bg-slate-50 text-center">
              <Film className="w-10 h-10 text-slate-400 mb-3" />
              <p className="text-sm font-semibold text-slate-800">
                Passo 1: apri la tua partita o highlights (MP4 H.264)
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-md leading-relaxed">
                Il file resta sul tuo computer e non viene mai inviato online. Funziona subito con
                qualsiasi registrazione TV, streaming o clip — senza Python né GPU.
              </p>
            </div>
          )}

          {/* Barra comandi precisi + scorciatoie */}
          <div className="px-4 py-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!videoUrl}
                onClick={() => handleStep(-2)}
                title="-2 secondi (←)"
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
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-md disabled:opacity-40"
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
                onClick={() => handleStep(2)}
                title="+2 secondi (→)"
                className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                aria-label="Velocità"
                className="ml-1 px-1.5 py-1 border border-slate-200 rounded-md bg-white font-mono text-[11px]"
              >
                <option value={0.25}>0.25×</option>
                <option value={0.5}>0.5×</option>
                <option value={1}>1×</option>
                <option value={1.5}>1.5×</option>
                <option value={2}>2×</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
              {videoMeta && (
                <span className="text-slate-500">
                  {videoMeta.w}×{videoMeta.h} · {formatTime(videoMeta.dur)}
                </span>
              )}
              <span className="font-semibold text-slate-800">{formatTime(currentSec)}</span>
              <button
                type="button"
                onClick={() => setStartSec(Math.floor(currentSec))}
                className="font-sans font-semibold text-teal-700 hover:text-teal-900"
              >
                Inizio [I]
              </button>
              <button
                type="button"
                onClick={() => setEndSec(Math.max(startSec, Math.ceil(currentSec)))}
                className="font-sans font-semibold text-teal-700 hover:text-teal-900"
              >
                Fine [O]
              </button>
            </div>
          </div>

          <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
            <span>Scorciatoie: <strong className="font-mono text-slate-700">Spazio</strong> Play/Pausa</span>
            <span><strong className="font-mono text-slate-700">← / →</strong> ±2s</span>
            <span><strong className="font-mono text-slate-700">I / O</strong> Inizio / Fine</span>
            <span><strong className="font-mono text-slate-700">1–8</strong> Fase rapida</span>
          </div>
        </section>

        {/* Scheda tagging guidata passo passo */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Passo A: Fase + Esito */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-semibold text-slate-900">
                  A. Cosa sta accadendo? (tasti 1–8)
                </h2>
                <span className="text-[11px] text-slate-500">{AREA_LABELS[area]}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PHASES.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => {
                      setPhase(qp.label);
                      setArea(qp.area);
                    }}
                    className={`px-2 py-1 text-[11px] rounded-md border transition-colors whitespace-nowrap ${
                      phase === qp.label
                        ? 'bg-slate-900 text-white border-slate-900 font-medium'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <span className="font-mono opacity-60 mr-1">{qp.key}</span>
                    {qp.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {(['POSITIVO', 'NEGATIVO', 'NEUTRO'] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOutcome(o)}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-md border transition-colors ${
                      outcome === o
                        ? o === 'POSITIVO'
                          ? 'bg-teal-700 text-white border-teal-700'
                          : o === 'NEGATIVO'
                            ? 'bg-red-700 text-white border-red-700'
                            : 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {o === 'POSITIVO' ? 'Riuscito' : o === 'NEGATIVO' ? 'Critico' : 'Neutro'}
                  </button>
                ))}
              </div>
            </div>

            {/* Passo B: Chi, quando e dove */}
            <div className="space-y-3 pt-3 border-t border-slate-100">
              <h2 className="text-xs font-semibold text-slate-900">
                B. Squadra, finestra e zona campo
              </h2>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-[11px] font-medium text-slate-600">Squadra</span>
                  <select
                    value={team}
                    onChange={(e) => {
                      setTeam(e.target.value as TeamSide);
                      setPlayerId('');
                    }}
                    className="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="PROPRIA">{ownTeamName}</option>
                    <option value="AVVERSARIA">{opponentTeamName}</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium text-slate-600">Giocatore chiave</span>
                  <select
                    value={playerId}
                    onChange={(e) => setPlayerId(e.target.value)}
                    className="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="">Tutta la squadra</option>
                    {teamPlayers.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.jersey} {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="text-[11px] font-medium text-slate-600">Inizio (s)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={startSec}
                    onChange={(e) => setStartSec(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium text-slate-600">Fine (s)</span>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={endSec}
                    onChange={(e) => setEndSec(Math.max(0, Number(e.target.value) || 0))}
                    className="mt-1 w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium text-slate-600">Classe</span>
                  <select
                    value={epistemicType}
                    onChange={(e) => setEpistemicType(e.target.value as EpistemicType)}
                    className="mt-1 w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="FATTO">FATTO</option>
                    <option value="MISURA">MISURA</option>
                    <option value="INFERENZA">INFERENZA</option>
                    <option value="RACCOMANDAZIONE">RACCOMANDAZIONE</option>
                  </select>
                </label>
              </div>

              <div>
                <span className="text-[11px] font-medium text-slate-600 block mb-1">
                  Zona del campo: <span className="font-mono text-slate-800">{zone}</span>
                </span>
                <div className="grid grid-cols-3 gap-1 p-1.5 bg-[#185C37] rounded-lg">
                  {PITCH_ZONES.map((z) => {
                    const active = zone === z;
                    const shortLabel = z
                      .replace('1/3 dif · ', 'Dif ')
                      .replace('Centrocampo · ', 'Cen ')
                      .replace('1/3 off · ', 'Off ')
                      .replace('Sinistra', 'Sx')
                      .replace('Centro', 'Ctr')
                      .replace('Destra', 'Dx');
                    return (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setZone(z)}
                        className={`py-1.5 text-[11px] font-mono rounded transition-colors ${
                          active
                            ? 'bg-white text-slate-900 font-semibold'
                            : 'bg-white/10 text-white/90 hover:bg-white/25'
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Passo C: Osservazione precisa */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <h2 className="text-xs font-semibold text-slate-900">
                C. Descrizione ed evidenza osservata
              </h2>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Titolo clip (es. Uscita pulita attirando la punta)"
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  area === 'PSICOLOGICA_OSSERVABILE'
                    ? 'Solo comportamenti osservabili (postura, gesti, richiami), mai diagnosi.'
                    : 'Cosa dimostra questa clip? Perché è utile per preparare la partita?'
                }
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
              />

              {errorMsg && <p className="text-xs text-red-700 font-medium">{errorMsg}</p>}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Salva in playlist ({videoName ? 'VERIFICATO' : 'SIMULATO'})
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Playlist clip filtrabile + export */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Playlist clip ({filteredEvents.length} / {events.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca clip..."
                className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg w-40 sm:w-52"
              />
            </div>

            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value as 'ALL' | TeamSide)}
              aria-label="Filtra squadra"
              className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">Tutte le squadre</option>
              <option value="PROPRIA">{ownTeamName}</option>
              <option value="AVVERSARIA">{opponentTeamName}</option>
            </select>

            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value as 'ALL' | EventOutcome)}
              aria-label="Filtra esito"
              className="px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="ALL">Tutti gli esiti</option>
              <option value="POSITIVO">Riuscito</option>
              <option value="NEGATIVO">Critico</option>
              <option value="NEUTRO">Neutro</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            Nessuna clip corrisponde ai filtri selezionati.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredEvents.map((ev) => (
              <div
                key={ev.id}
                className="px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono text-slate-700">{ev.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatTime(ev.startSec)}–{formatTime(ev.endSec)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.team === 'PROPRIA' ? ownTeamName : opponentTeamName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.phase}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        ev.outcome === 'POSITIVO'
                          ? 'text-teal-700 font-medium'
                          : ev.outcome === 'NEGATIVO'
                            ? 'text-red-700 font-medium'
                            : 'text-slate-600'
                      }
                    >
                      {OUTCOME_LABELS[ev.outcome]}
                    </span>
                    {ev.zone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{ev.zone}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className={`font-mono font-semibold ${EPISTEMIC_COLORS[ev.epistemicType]}`}>
                      {ev.epistemicType}
                    </span>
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
