import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Camera,
  Check,
  Circle,
  Download,
  Film,
  Grid,
  Link2,
  MapPin,
  Minus,
  MoreHorizontal,
  MousePointer2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  PenTool,
  Play,
  Redo2,
  Repeat,
  Search,
  Settings2,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  Trash2,
  Undo2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  AREA_LABELS,
  DataStatus,
  DrawShape,
  DrawTool,
  EPISTEMIC_COLORS,
  EventOutcome,
  EventTag,
  MatchMeta,
  OUTCOME_LABELS,
  PlayerProfile,
  TAG_CATEGORY_LABELS,
  TAG_CATEGORY_ORDER,
  TagButtonDef,
  TagCategory,
  TeamSide,
  TimelineSnapshot,
} from '../types';
import { PitchMarkings, ZonePitchSvg } from './TacticalPitchSvg';
import {
  captureAnnotatedScreenshot,
  computeContainRect,
  DRAW_VIEWBOX_H,
  DRAW_VIEWBOX_W,
  getCurvedArrowControlPoint,
  hexToRgba,
} from '../utils/telestration';
import { generateSummaryReelWebm } from '../utils/reelExporter';
import { TagEditorModal } from './TagEditorModal';

interface VideoTagViewProps {
  meta: MatchMeta;
  events: EventTag[];
  snapshots: TimelineSnapshot[];
  tagButtons: TagButtonDef[];
  playerProfiles: PlayerProfile[];
  onAddEvent: (event: EventTag) => void;
  onUpdateEvent: (event: EventTag) => void;
  onDeleteEvent: (id: string) => void;
  onAddSnapshot: (snapshot: TimelineSnapshot) => void;
  onUpdateSnapshot: (snapshot: TimelineSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onSaveTagButtons: (buttons: TagButtonDef[]) => void;
  onResetTagButtons: () => void;
  onOpenTracking: () => void;
}

type BottomTab = 'playlist' | 'snapshots' | 'reel';
type TagMode = 'instant' | 'toggle';

const DRAW_COLORS = [
  { hex: '#FACC15', label: 'Giallo broadcast' },
  { hex: '#FFFFFF', label: 'Bianco' },
  { hex: '#2DD4BF', label: 'Teal' },
  { hex: '#EF4444', label: 'Rosso' },
  { hex: '#38BDF8', label: 'Ciano' },
  { hex: '#FB923C', label: 'Arancione' },
  { hex: '#4ADE80', label: 'Verde' },
  { hex: '#C084FC', label: 'Viola' },
];

const DRAW_TOOLS: Array<{
  id: DrawTool;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'pointer', label: 'Video', icon: MousePointer2 },
  { id: 'spotlight', label: 'Faro', icon: Sparkles },
  { id: 'ring', label: 'Anello', icon: Circle },
  { id: 'arrow', label: 'Freccia', icon: ArrowUpRight },
  { id: 'dashedArrow', label: 'Tratt.', icon: MoreHorizontal },
  { id: 'curvedArrow', label: 'Curva', icon: Redo2 },
  { id: 'line', label: 'Linea', icon: Minus },
  { id: 'dashedLine', label: 'L. Tratt', icon: MoreHorizontal },
  { id: 'connector', label: 'Lega', icon: Link2 },
  { id: 'rect', label: 'Zona', icon: Square },
  { id: 'freehand', label: 'Matita', icon: PenTool },
];

function formatTime(sec: number, showTenths = false): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const m = Math.floor(safe / 60);
  const s = Math.floor(safe % 60);
  const base = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  if (!showTenths) return base;
  const d = Math.floor((safe - Math.floor(safe)) * 10);
  return `${base}.${d}`;
}

export const VideoTagView: React.FC<VideoTagViewProps> = ({
  meta,
  events,
  snapshots,
  tagButtons,
  playerProfiles,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSnapshot,
  onUpdateSnapshot,
  onDeleteSnapshot,
  onSaveTagButtons,
  onResetTagButtons,
  onOpenTracking,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const svgDrawRef = useRef<SVGSVGElement | null>(null);
  const reelAbortRef = useRef<AbortController | null>(null);

  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [mobileCategory, setMobileCategory] = useState<TagCategory>('POSSESSO');
  const [railOpen, setRailOpen] = useState<boolean>(true);

  const ownTeamName = meta.ownTeam;
  const opponentTeamName = meta.opponentTeam;

  // Player video state
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState<string>('');
  const [videoMeta, setVideoMeta] = useState<{ w: number; h: number; dur: number } | null>(null);
  const [videoError, setVideoError] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [currentSec, setCurrentSec] = useState<number>(0);

  // Clip attiva & loop playback
  const [activeClipId, setActiveClipId] = useState<string | null>(null);
  const [loopActiveClip, setLoopActiveClip] = useState<boolean>(false);

  // Telestration state
  const [drawTool, setDrawTool] = useState<DrawTool>('pointer');
  const [drawColor, setDrawColor] = useState<string>(DRAW_COLORS[0].hex);
  const [strokeWidth, setStrokeWidth] = useState<number>(4.5);
  const [autoClearOnPlay, setAutoClearOnPlay] = useState<boolean>(true);
  const [shapes, setShapes] = useState<DrawShape[]>([]);
  const [redoStack, setRedoStack] = useState<DrawShape[]>([]);
  const [draftShape, setDraftShape] = useState<DrawShape | null>(null);
  const [shapesTimeSec, setShapesTimeSec] = useState<number | null>(null);

  // Live Code Window state
  const [tagMode, setTagMode] = useState<TagMode>('instant');
  const [openRecording, setOpenRecording] = useState<{
    btn: TagButtonDef;
    startSec: number;
    team: TeamSide;
    outcome: EventOutcome;
  } | null>(null);
  const [team, setTeam] = useState<TeamSide>('PROPRIA');
  const [outcomeOverride, setOutcomeOverride] = useState<'AUTO' | EventOutcome>('AUTO');
  const [playerId, setPlayerId] = useState<string>('');
  const [zone, setZone] = useState<string>('Centrocampo · Centro');
  const [showZonePopover, setShowZonePopover] = useState<boolean>(false);
  const [showTagEditor, setShowTagEditor] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');

  // Bottom drawer & filtri
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [bottomTab, setBottomTab] = useState<BottomTab>('playlist');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [teamFilter, setTeamFilter] = useState<'ALL' | TeamSide>('ALL');
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | EventOutcome>('ALL');
  const [activeSnapshotPreview, setActiveSnapshotPreview] = useState<TimelineSnapshot | null>(null);

  const openDrawerTab = (tab: BottomTab) => {
    if (drawerOpen && bottomTab === tab) {
      setDrawerOpen(false);
    } else {
      setBottomTab(tab);
      setDrawerOpen(true);
    }
  };

  // Video riepilogativo exporter state
  const [includeTitleCard, setIncludeTitleCard] = useState<boolean>(true);
  const [isExportingReel, setIsExportingReel] = useState<boolean>(false);
  const [reelProgress, setReelProgress] = useState<{ percent: number; label: string }>({
    percent: 0,
    label: '',
  });
  const [reelUrl, setReelUrl] = useState<string | null>(null);
  const [reelFilename, setReelFilename] = useState<string>('');
  const [reelError, setReelError] = useState<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2800);
  };

  const activeClip = useMemo(
    () => events.find((e) => e.id === activeClipId) ?? null,
    [events, activeClipId],
  );

  const timelineMaxSec = useMemo(() => {
    const maxEv = events.reduce((acc, ev) => Math.max(acc, ev.endSec), 0);
    const maxSnap = snapshots.reduce((acc, sn) => Math.max(acc, sn.timeSec), 0);
    const dur = videoMeta?.dur ?? 0;
    return Math.max(30, Math.ceil(Math.max(dur, maxEv + 2, maxSnap + 2)));
  }, [events, snapshots, videoMeta]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (reelUrl) URL.revokeObjectURL(reelUrl);
    };
  }, [reelUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate, videoUrl]);

  // Misura precisa del viewport video per agganciare l'overlay SVG ESATTAMENTE ai pixel del frame
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setViewportSize({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pulizia automatica dei disegni quando l'utente avanza nel video
  useEffect(() => {
    if (!autoClearOnPlay || shapes.length === 0 || shapesTimeSec === null) return;
    if (Math.abs(currentSec - shapesTimeSec) > 0.4) {
      setShapes([]);
      setRedoStack([]);
      setShapesTimeSec(null);
    }
  }, [currentSec, autoClearOnPlay, shapes.length, shapesTimeSec]);

  // Helper: legge sempre il frame ESATTO direttamente dal player video (evita ritardi di onTimeUpdate)
  const getExactCurrentSec = (): number => {
    const v = videoRef.current;
    if (v && Number.isFinite(v.currentTime)) {
      return v.currentTime;
    }
    return currentSec;
  };

  // Salvataggio automatico immediato di un tag (1-click o chiusura IN/OUT)
  const triggerTagButton = (btn: TagButtonDef) => {
    const nowSec = getExactCurrentSec();
    setCurrentSec(nowSec);
    const nextStatus: DataStatus = videoName ? 'VERIFICATO' : 'SIMULATO';

    if (tagMode === 'toggle') {
      if (openRecording && openRecording.btn.id === btn.id) {
        const s = Math.min(openRecording.startSec, nowSec);
        const e = Math.max(s + 1, nowSec);
        const nextNum = events.length + 1;
        const evId = `EV-${String(nextNum).padStart(3, '0')}`;
        const chosenOutcome =
          outcomeOverride === 'AUTO' ? openRecording.outcome : outcomeOverride;
        onAddEvent({
          id: evId,
          phase: btn.label,
          label: `${btn.label}${playerId ? ` · #${playerProfiles.find((p) => p.id === playerId)?.jersey ?? ''}` : ''}`,
          team: openRecording.team,
          startSec: Number(s.toFixed(2)),
          endSec: Number(e.toFixed(2)),
          outcome: chosenOutcome,
          epistemicType: 'FATTO',
          source: videoName
            ? `Video locale ${videoName} ${formatTime(s, true)}–${formatTime(e, true)}`
            : `Tag rapido SIMULATO ${formatTime(s, true)}–${formatTime(e, true)}`,
          status: nextStatus,
          playerId: playerId || undefined,
          zone,
          note: '',
          area: btn.area,
          color: btn.color,
        });
        setOpenRecording(null);
        showToast(`Salvato ${evId} · ${btn.label} (${formatTime(s)}–${formatTime(e)})`);
        return;
      }
      setOpenRecording({
        btn,
        startSec: nowSec,
        team,
        outcome: outcomeOverride === 'AUTO' ? btn.defaultOutcome : outcomeOverride,
      });
      showToast(`Registrazione "${btn.label}" avviata da ${formatTime(nowSec, true)}`);
      return;
    }

    // Modalità 1-click istantanea: pre-roll / post-roll automatico
    const s = Math.max(0, nowSec - btn.preRollSec);
    const e = Math.min(
      videoMeta?.dur ?? timelineMaxSec,
      Math.max(s + 1, nowSec + btn.postRollSec),
    );
    const nextNum = events.length + 1;
    const evId = `EV-${String(nextNum).padStart(3, '0')}`;
    const chosenOutcome = outcomeOverride === 'AUTO' ? btn.defaultOutcome : outcomeOverride;
    const pObj = playerProfiles.find((p) => p.id === playerId);

    onAddEvent({
      id: evId,
      phase: btn.label,
      label: pObj ? `${btn.label} · #${pObj.jersey} ${pObj.name.replace(/\s*\(Demo\)/i, '')}` : btn.label,
      team,
      startSec: Number(s.toFixed(2)),
      endSec: Number(e.toFixed(2)),
      outcome: chosenOutcome,
      epistemicType: 'FATTO',
      source: videoName
        ? `Video locale ${videoName} ${formatTime(s, true)}–${formatTime(e, true)}`
        : `Tag rapido SIMULATO ${formatTime(s, true)}–${formatTime(e, true)}`,
      status: nextStatus,
      playerId: playerId || undefined,
      zone,
      note: '',
      area: btn.area,
      color: btn.color,
    });
    showToast(`Salvato ${evId} · ${btn.label} (${formatTime(s)}–${formatTime(e)})`);
  };

  // Cattura screenshot annotato al MILLISECONDO ESATTO del frame visualizzato
  const handleCaptureSnapshot = () => {
    const v = videoRef.current;
    if (v && !v.paused) {
      v.pause();
    }
    const exactSec = v && Number.isFinite(v.currentTime) ? v.currentTime : currentSec;
    const t = Number(exactSec.toFixed(3));
    setCurrentSec(t);

    const snapId = `SC-${String(snapshots.length + 1).padStart(3, '0')}`;
    const linked = activeClip && t >= activeClip.startSec - 0.1 && t <= activeClip.endSec + 0.1
      ? activeClip
      : events.find((ev) => t >= ev.startSec - 0.1 && t <= ev.endSec + 0.1) ?? null;

    const label = linked ? `${linked.phase}` : `Fermo immagine ${formatTime(t, true)}`;
    const color = shapes[shapes.length - 1]?.color ?? linked?.color ?? '#FACC15';

    const dataUrl = captureAnnotatedScreenshot({
      videoEl: v,
      hasVideo: Boolean(videoUrl),
      shapes,
      badgeText: `${snapId} · ${formatTime(t, true)} · ${label}`,
    });

    onAddSnapshot({
      id: snapId,
      timeSec: t,
      holdSec: 3.5,
      label,
      team: linked?.team ?? team,
      color,
      shapes: [...shapes],
      imageDataUrl: dataUrl,
      linkedEventId: linked?.id,
      createdAt: new Date().toISOString(),
      status: videoUrl ? 'VERIFICATO' : 'SIMULATO',
    });

    showToast(`Screen ${snapId} fissato a ${formatTime(t, true)}`);
  };

  // Scorciatoie da tastiera live (disattivate dentro input/textarea/select o modali)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showTagEditor) return;
      if (e.key === 'Escape') {
        if (activeSnapshotPreview) {
          setActiveSnapshotPreview(null);
          return;
        }
        if (drawerOpen) {
          setDrawerOpen(false);
          return;
        }
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const v = videoRef.current;
      if (e.code === 'Space' && v && videoUrl) {
        e.preventDefault();
        if (v.paused) {
          if (autoClearOnPlay) {
            setShapes([]);
            setShapesTimeSec(null);
          }
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-2);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(2);
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleCaptureSnapshot();
      } else if (e.key.toLowerCase() === 'l') {
        setLoopActiveClip((prev) => !prev);
      } else {
        const keyUpper = e.key.toUpperCase();
        const match = tagButtons.find((b) => b.key.toUpperCase() === keyUpper);
        if (match) {
          e.preventDefault();
          triggerTagButton(match);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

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
    setShapes([]);
    setShapesTimeSec(null);
    e.target.value = '';
  };

  const handleTogglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      if (autoClearOnPlay && shapes.length > 0) {
        setShapes([]);
        setShapesTimeSec(null);
      }
      v.play().catch((err) => {
        setVideoError(`Riproduzione bloccata dal browser: ${String(err)}`);
      });
    } else {
      v.pause();
    }
  };

  const handleStep = (deltaSec: number) => {
    const v = videoRef.current;
    if (!v) {
      setCurrentSec((prev) => Math.max(0, Math.min(timelineMaxSec, prev + deltaSec)));
      return;
    }
    v.pause();
    const maxDur = Number.isFinite(v.duration) ? v.duration : timelineMaxSec;
    const next = Math.max(0, Math.min(maxDur, v.currentTime + deltaSec));
    v.currentTime = next;
    setCurrentSec(next);
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(timelineMaxSec, sec));
    setCurrentSec(clamped);
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
  };

  const handlePlayClip = (ev: EventTag, loop = false) => {
    setActiveClipId(ev.id);
    setLoopActiveClip(loop);
    setCurrentSec(ev.startSec);
    setDrawerOpen(false);
    if (autoClearOnPlay) {
      setShapes([]);
      setShapesTimeSec(null);
    }
    if (videoRef.current) {
      videoRef.current.currentTime = ev.startSec;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleJumpSnapshot = (snap: TimelineSnapshot) => {
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = snap.timeSec;
    }
    setCurrentSec(snap.timeSec);
    setShapes(snap.shapes);
    setShapesTimeSec(snap.timeSec);
    setRedoStack([]);
    if (!videoUrl) {
      setActiveSnapshotPreview(snap);
    } else {
      setDrawerOpen(false);
    }
  };

  // Telestration pointer handlers
  const getSvgCoords = (e: React.PointerEvent<SVGSVGElement>): { x: number; y: number } => {
    const rect = svgDrawRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * DRAW_VIEWBOX_W,
      y: ((e.clientY - rect.top) / rect.height) * DRAW_VIEWBOX_H,
    };
  };

  const handleDrawDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drawTool === 'pointer') return;
    // Metti in pausa automaticamente e blocca il timestamp ESATTO del frame
    const v = videoRef.current;
    if (v && !v.paused) {
      v.pause();
    }
    const exactSec = v && Number.isFinite(v.currentTime) ? v.currentTime : currentSec;
    setCurrentSec(exactSec);
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getSvgCoords(e);
    setShapesTimeSec(exactSec);
    setDraftShape({
      id: `S-${Date.now()}`,
      tool: drawTool,
      color: drawColor,
      strokeWidth,
      x1: x,
      y1: y,
      x2: x,
      y2: y,
      points: drawTool === 'freehand' ? [{ x, y }] : undefined,
    });
  };

  const handleDrawMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draftShape) return;
    const { x, y } = getSvgCoords(e);
    setDraftShape((prev) => {
      if (!prev) return null;
      if (prev.tool === 'freehand') {
        return { ...prev, points: [...(prev.points ?? []), { x, y }] };
      }
      return { ...prev, x2: x, y2: y };
    });
  };

  const handleDrawUp = () => {
    if (!draftShape) return;
    setShapes((prev) => [...prev, draftShape]);
    setRedoStack([]);
    setDraftShape(null);
  };

  const renderShapeSvg = (s: DrawShape) => {
    if (s.tool === 'spotlight') {
      const cx = s.x2;
      const cy = s.y2;
      const rx = Math.max(36, Math.min(140, Math.abs(s.x2 - s.x1) * 0.9 || 54));
      const ry = rx * 0.36;
      const topHalfW = rx * 0.42;
      const gradId = `spot-${s.id}`;
      return (
        <g key={s.id}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.04" />
              <stop offset="55%" stopColor={s.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0.46" />
            </linearGradient>
          </defs>
          <polygon
            points={`${cx - topHalfW},0 ${cx + topHalfW},0 ${cx + rx},${cy} ${cx - rx},${cy}`}
            fill={`url(#${gradId})`}
          />
          <line x1={cx - topHalfW} y1={0} x2={cx - rx} y2={cy} stroke={s.color} strokeOpacity="0.3" strokeWidth="2" />
          <line x1={cx + topHalfW} y1={0} x2={cx + rx} y2={cy} stroke={s.color} strokeOpacity="0.3" strokeWidth="2" />
          <ellipse cx={cx} cy={cy} rx={rx * 1.1} ry={ry * 1.15} fill={hexToRgba(s.color, 0.22)} />
          <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={s.color} strokeWidth={Math.max(2.5, s.strokeWidth * 0.75)} />
        </g>
      );
    }
    if (s.tool === 'ring') {
      const r = Math.max(28, Math.hypot(s.x2 - s.x1, s.y2 - s.y1));
      const ry = r * 0.4;
      return (
        <g key={s.id}>
          <ellipse cx={s.x1} cy={s.y1} rx={r} ry={ry} fill={hexToRgba(s.color, 0.2)} stroke={s.color} strokeWidth={s.strokeWidth} />
          <ellipse cx={s.x1} cy={s.y1} rx={r * 0.72} ry={ry * 0.72} fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth={Math.max(1.5, s.strokeWidth * 0.45)} />
        </g>
      );
    }
    if (s.tool === 'line' || s.tool === 'dashedLine') {
      return (
        <line
          key={s.id}
          x1={s.x1}
          y1={s.y1}
          x2={s.x2}
          y2={s.y2}
          stroke={s.color}
          strokeWidth={s.strokeWidth}
          strokeDasharray={s.tool === 'dashedLine' ? '12 8' : undefined}
          strokeLinecap="round"
        />
      );
    }
    if (s.tool === 'connector') {
      const dotR = Math.max(5, s.strokeWidth * 1.4);
      return (
        <g key={s.id}>
          <line x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke={s.color} strokeWidth={s.strokeWidth} strokeDasharray="8 6" />
          <circle cx={s.x1} cy={s.y1} r={dotR} fill={s.color} stroke="#0B1120" strokeWidth="2" />
          <circle cx={s.x2} cy={s.y2} r={dotR} fill={s.color} stroke="#0B1120" strokeWidth="2" />
        </g>
      );
    }
    if (s.tool === 'arrow' || s.tool === 'dashedArrow') {
      const dx = s.x2 - s.x1;
      const dy = s.y2 - s.y1;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const head = Math.max(16, s.strokeWidth * 3.6);
      const px = -uy * (head * 0.52);
      const py = ux * (head * 0.52);
      return (
        <g key={s.id}>
          <line
            x1={s.x1}
            y1={s.y1}
            x2={s.x2 - ux * head * 0.5}
            y2={s.y2 - uy * head * 0.5}
            stroke={s.color}
            strokeWidth={s.strokeWidth}
            strokeDasharray={s.tool === 'dashedArrow' ? '12 8' : undefined}
            strokeLinecap="round"
          />
          <polygon
            points={`${s.x2},${s.y2} ${s.x2 - ux * head + px},${s.y2 - uy * head + py} ${s.x2 - ux * head - px},${s.y2 - uy * head - py}`}
            fill={s.color}
          />
        </g>
      );
    }
    if (s.tool === 'curvedArrow') {
      const { cx, cy } = getCurvedArrowControlPoint(s.x1, s.y1, s.x2, s.y2);
      const dx = s.x2 - cx;
      const dy = s.y2 - cy;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const head = Math.max(16, s.strokeWidth * 3.6);
      const px = -uy * (head * 0.52);
      const py = ux * (head * 0.52);
      return (
        <g key={s.id}>
          <path
            d={`M ${s.x1} ${s.y1} Q ${cx} ${cy} ${s.x2} ${s.y2}`}
            fill="none"
            stroke={s.color}
            strokeWidth={s.strokeWidth}
            strokeLinecap="round"
          />
          <polygon
            points={`${s.x2},${s.y2} ${s.x2 - ux * head + px},${s.y2 - uy * head + py} ${s.x2 - ux * head - px},${s.y2 - uy * head - py}`}
            fill={s.color}
          />
        </g>
      );
    }
    if (s.tool === 'rect') {
      return (
        <rect
          key={s.id}
          x={Math.min(s.x1, s.x2)}
          y={Math.min(s.y1, s.y2)}
          width={Math.abs(s.x2 - s.x1)}
          height={Math.abs(s.y2 - s.y1)}
          rx={4}
          fill={hexToRgba(s.color, 0.18)}
          stroke={s.color}
          strokeWidth={s.strokeWidth}
          strokeDasharray="10 6"
        />
      );
    }
    if (s.tool === 'freehand' && s.points && s.points.length > 1) {
      const d = s.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
      return (
        <path
          key={s.id}
          d={d}
          fill="none"
          stroke={s.color}
          strokeWidth={s.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    }
    return null;
  };

  // Generazione video riepilogativo .webm
  const handleGenerateReel = async () => {
    if (events.length === 0 && snapshots.length === 0) {
      setReelError('Aggiungi almeno una clip o uno screenshot prima di generare il video.');
      return;
    }
    setReelError('');
    setIsExportingReel(true);
    setReelProgress({ percent: 0, label: 'Preparazione rendering...' });
    const controller = new AbortController();
    reelAbortRef.current = controller;

    try {
      const result = await generateSummaryReelWebm({
        videoUrl,
        ownTeam: ownTeamName,
        opponentTeam: opponentTeamName,
        competition: meta.competition,
        matchDate: meta.matchDate,
        events,
        snapshots,
        includeTitleCard,
        onProgress: setReelProgress,
        signal: controller.signal,
      });
      if (reelUrl) URL.revokeObjectURL(reelUrl);
      const url = URL.createObjectURL(result.blob);
      setReelUrl(url);
      setReelFilename(result.filename);
      showToast('Video riepilogativo pronto per il download!');
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setReelError(
          err instanceof Error
            ? err.message
            : 'Errore durante la generazione del video riepilogativo.',
        );
      }
    } finally {
      setIsExportingReel(false);
      reelAbortRef.current = null;
    }
  };

  const phaseCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ev of events) {
      map[ev.phase] = (map[ev.phase] ?? 0) + 1;
    }
    return map;
  }, [events]);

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
    const headers = ['ID', 'Inizio_s', 'Fine_s', 'Squadra', 'Fase', 'Esito', 'Area', 'Zona', 'Classe', 'Stato', 'Descrizione', 'Nota', 'Fonte'];
    const esc = (v: string | number | undefined) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredEvents.map((ev) =>
      [ev.id, ev.startSec.toFixed(1), ev.endSec.toFixed(1), ev.team, ev.phase, ev.outcome, AREA_LABELS[ev.area], ev.zone ?? '', ev.epistemicType, ev.status, ev.label, ev.note, ev.source].map(esc).join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playlist-clip-match-analysis.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), events: filteredEvents, snapshots: snapshots.map(({ imageDataUrl: _, ...rest }) => rest) }, null, 2)],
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
  const playheadPct = Math.max(0, Math.min(100, (currentSec / timelineMaxSec) * 100));

  const rulerTicks = useMemo(() => {
    const step = timelineMaxSec <= 45 ? 5 : timelineMaxSec <= 120 ? 15 : 60;
    const ticks: number[] = [];
    for (let t = 0; t <= timelineMaxSec; t += step) ticks.push(t);
    return ticks;
  }, [timelineMaxSec]);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col gap-2 overflow-hidden">
      {/* Header ultra-compatto */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex items-baseline gap-2.5">
          <h1 className="text-sm lg:text-base font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Sala Video & Live Tagging
          </h1>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            {events.length} clip · {snapshots.length} screen
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md cursor-pointer transition-colors whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            {videoName ? 'Cambia MP4' : 'Apri MP4'}
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={() => openDrawerTab('playlist')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
              drawerOpen && bottomTab === 'playlist'
                ? 'bg-teal-700 text-white border-teal-700'
                : 'bg-white dark:bg-[#111927] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Playlist ({events.length})
          </button>
          <button
            type="button"
            onClick={() => openDrawerTab('snapshots')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap ${
              drawerOpen && bottomTab === 'snapshots'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-white dark:bg-[#111927] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Screen ({snapshots.length})
          </button>
          <button
            type="button"
            onClick={() => openDrawerTab('reel')}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
              drawerOpen && bottomTab === 'reel'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-500'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Video riepilogo
          </button>
          <button
            type="button"
            onClick={() => setRailOpen((v) => !v)}
            title={railOpen ? 'Nascondi pannello tag (modalità cinema)' : 'Mostra pannello tag'}
            className="hidden md:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
          >
            {railOpen ? (
              <PanelRightClose className="w-3.5 h-3.5" />
            ) : (
              <>
                <PanelRightOpen className="w-3.5 h-3.5" />
                Tag
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenTracking}
            className="hidden sm:inline-flex px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
          >
            Tracking 2D
          </button>
        </div>
      </div>

      {/* COCKPIT PRO AFFIANCATO: Video grande a piena altezza (SX) | Pannello Tag slim 5 categorie (DX) */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-2 overflow-hidden">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-1.5 overflow-hidden">
          <section className="flex-1 min-h-0 flex flex-col rounded-xl overflow-hidden border border-slate-300 dark:border-slate-800 bg-[#060A12]">
            {/* Barra telestrazione su UNA sola riga per massimizzare l'altezza del video */}
            <div className="shrink-0 px-2 py-1 bg-[#0B1120] border-b border-slate-800 flex items-center justify-between gap-2 overflow-x-auto">
              <div className="flex items-center gap-0.5 shrink-0">
                {DRAW_TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  const active = drawTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setDrawTool(tool.id)}
                      title={tool.label}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium rounded transition-colors ${
                        active
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">{tool.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-1">
                  {DRAW_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      aria-label={c.label}
                      title={c.label}
                      onClick={() => setDrawColor(c.hex)}
                      className={`w-3.5 h-3.5 rounded-full transition-transform ${
                        drawColor === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
                <span className="h-3 w-px bg-slate-700" aria-hidden="true" />
                {[
                  { v: 3, lbl: 'S' },
                  { v: 5, lbl: 'M' },
                  { v: 8, lbl: 'L' },
                ].map((sz) => (
                  <button
                    key={sz.v}
                    type="button"
                    onClick={() => setStrokeWidth(sz.v)}
                    className={`px-1 py-0.5 rounded font-mono text-[10px] leading-none ${
                      strokeWidth === sz.v
                        ? 'bg-slate-600 text-white font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {sz.lbl}
                  </button>
                ))}
                <span className="h-3 w-px bg-slate-700" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setAutoClearOnPlay((v) => !v)}
                  title="Pulisce automaticamente i disegni quando premi Play o scorri la timeline"
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium border transition-colors ${
                    autoClearOnPlay
                      ? 'bg-teal-900/60 border-teal-600/60 text-teal-300'
                      : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  Auto: {autoClearOnPlay ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  disabled={shapes.length === 0}
                  onClick={() => {
                    const last = shapes[shapes.length - 1];
                    setShapes((prev) => prev.slice(0, -1));
                    if (last) setRedoStack((prev) => [...prev, last]);
                  }}
                  title="Annulla"
                  className="p-0.5 text-slate-300 hover:text-white disabled:opacity-30"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={redoStack.length === 0}
                  onClick={() => {
                    const item = redoStack[redoStack.length - 1];
                    setRedoStack((prev) => prev.slice(0, -1));
                    if (item) setShapes((prev) => [...prev, item]);
                  }}
                  title="Ripristina"
                  className="p-0.5 text-slate-300 hover:text-white disabled:opacity-30"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={shapes.length === 0}
                  onClick={() => {
                    setShapes([]);
                    setRedoStack([]);
                    setShapesTimeSec(null);
                  }}
                  title="Pulisci lavagna"
                  className="text-[10px] font-medium text-slate-300 hover:text-white disabled:opacity-30 whitespace-nowrap"
                >
                  Pulisci ({shapes.length})
                </button>
                <button
                  type="button"
                  onClick={handleCaptureSnapshot}
                  title="Salva fermo immagine con i disegni nella timeline (S)"
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors whitespace-nowrap"
                >
                  <Camera className="w-3 h-3" />
                  [S]
                </button>
              </div>
            </div>

            {/* Viewport video + SVG overlay AGGANCIATO AI PIXEL DEL VIDEO (zero offset su screen!) */}
            <div
              ref={viewportRef}
              className="relative flex-1 min-h-[160px] bg-[#060A12] overflow-hidden select-none"
            >
              {(() => {
                const mediaW = videoUrl && videoMeta?.w ? videoMeta.w : 16;
                const mediaH = videoUrl && videoMeta?.h ? videoMeta.h : 9;
                const overlayRect = computeContainRect(
                  viewportSize.w,
                  viewportSize.h,
                  mediaW,
                  mediaH,
                );
                const hasMeasured = viewportSize.w > 0 && viewportSize.h > 0;

                return (
                  <>
                    {videoUrl ? (
                      <video
                        ref={videoRef}
                        src={videoUrl}
                        playsInline
                        preload="metadata"
                        onClick={() => {
                          if (drawTool === 'pointer') handleTogglePlay();
                        }}
                        onLoadedMetadata={(e) => {
                          const el = e.currentTarget;
                          setVideoMeta({ w: el.videoWidth, h: el.videoHeight, dur: el.duration });
                          el.playbackRate = playbackRate;
                          setVideoError('');
                        }}
                        onPlay={() => {
                          setIsPlaying(true);
                          if (autoClearOnPlay && shapes.length > 0) {
                            setShapes([]);
                            setShapesTimeSec(null);
                          }
                        }}
                        onPause={(e) => {
                          setIsPlaying(false);
                          setCurrentSec(e.currentTarget.currentTime);
                        }}
                        onSeeked={(e) => {
                          setCurrentSec(e.currentTarget.currentTime);
                        }}
                        onTimeUpdate={(e) => {
                          const t = e.currentTarget.currentTime;
                          setCurrentSec(t);
                          if (loopActiveClip && activeClip && t >= activeClip.endSec) {
                            e.currentTarget.currentTime = activeClip.startSec;
                          }
                        }}
                        onError={() =>
                          setVideoError(
                            'Formato non decodificato dal browser (spesso H.265/HEVC). Convertilo in MP4 H.264 con HandBrake o VLC.',
                          )
                        }
                        className="w-full h-full object-contain bg-black cursor-pointer"
                      />
                    ) : (
                      <div className="w-full h-full relative flex items-center justify-center p-2">
                        <svg
                          viewBox="0 0 1050 680"
                          className="w-full h-full max-w-full max-h-full opacity-70"
                          preserveAspectRatio="xMidYMid meet"
                          aria-hidden="true"
                        >
                          <PitchMarkings />
                        </svg>
                        <div className="absolute inset-0 bg-gradient-to-t from-[#060A12]/70 via-transparent to-[#060A12]/25 flex flex-col items-center justify-center px-4 text-center pointer-events-none">
                          <Film className="w-7 h-7 text-teal-400 mb-1.5" />
                          <p className="text-xs sm:text-sm font-semibold text-white">
                            Apri un MP4 locale — oppure prova subito Faro, Frecce e Screen [S]
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Layer SVG telestrazione allineato ESATTAMENTE al rettangolo video renderizzato */}
                    <svg
                      ref={svgDrawRef}
                      viewBox={`0 0 ${DRAW_VIEWBOX_W} ${DRAW_VIEWBOX_H}`}
                      preserveAspectRatio="none"
                      onPointerDown={handleDrawDown}
                      onPointerMove={handleDrawMove}
                      onPointerUp={handleDrawUp}
                      style={
                        hasMeasured
                          ? {
                              left: `${overlayRect.x}px`,
                              top: `${overlayRect.y}px`,
                              width: `${overlayRect.w}px`,
                              height: `${overlayRect.h}px`,
                            }
                          : undefined
                      }
                      className={`absolute ${hasMeasured ? '' : 'inset-0 w-full h-full'} ${
                        drawTool === 'pointer' ? 'pointer-events-none' : 'cursor-crosshair touch-none'
                      }`}
                    >
                      {shapes.map(renderShapeSvg)}
                      {draftShape && renderShapeSvg(draftShape)}
                    </svg>
                  </>
                );
              })()}

              {/* Indicatore registrazione toggle IN/OUT */}
              {openRecording && (
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-red-600/95 text-white text-[11px] font-mono font-bold flex items-center gap-1.5 shadow-lg pointer-events-none">
                  REC · {openRecording.btn.label} da {formatTime(openRecording.startSec)}
                </div>
              )}

              {/* Toast salvataggio rapido */}
              {toast && (
                <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-md bg-slate-950/90 border border-teal-500/60 text-teal-200 text-xs font-medium flex items-center gap-1.5 shadow-xl pointer-events-none">
                  <Check className="w-3.5 h-3.5 text-teal-400" />
                  {toast}
                </div>
              )}

              {videoError && (
                <div className="absolute inset-0 bg-slate-950/95 flex items-center justify-center p-6 text-center z-20">
                  <div className="max-w-md space-y-2 text-white">
                    <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
                    <p className="text-sm font-semibold">Formato video non supportato</p>
                    <p className="text-xs text-slate-300">{videoError}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Transport bar compatta */}
            <div className="shrink-0 px-2.5 py-1.5 bg-[#0B1120] border-t border-slate-800 flex flex-wrap items-center justify-between gap-1.5 text-xs text-slate-300">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStep(-2)}
                  title="-2s (←)"
                  className="p-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded text-slate-200"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(-1 / 25)}
                  className="px-1.5 py-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded font-mono text-[10px]"
                >
                  -1f
                </button>
                <button
                  type="button"
                  disabled={!videoUrl}
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-semibold rounded disabled:opacity-40"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Pausa' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1 / 25)}
                  className="px-1.5 py-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded font-mono text-[10px]"
                >
                  +1f
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(2)}
                  title="+2s (→)"
                  className="p-1 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded text-slate-200"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <select
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  aria-label="Velocità"
                  className="ml-0.5 px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded font-mono text-[10px] text-slate-100"
                >
                  <option value={0.25}>0.25×</option>
                  <option value={0.5}>0.5×</option>
                  <option value={1}>1×</option>
                  <option value={1.5}>1.5×</option>
                  <option value={2}>2×</option>
                </select>
                <button
                  type="button"
                  onClick={() => setLoopActiveClip((prev) => !prev)}
                  title="Loop clip attiva (L)"
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-medium ${
                    loopActiveClip
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  <Repeat className="w-3 h-3" />
                  Loop
                </button>
              </div>

              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                {videoMeta && (
                  <span className="text-[10px] text-slate-400 hidden sm:inline">
                    {formatTime(videoMeta.dur)}
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-teal-300 text-[11px] font-semibold">
                  {formatTime(currentSec, true)}
                </span>
              </div>
            </div>
          </section>

          {/* Timeline multi-traccia compatta */}
          <section className="shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111927] px-2.5 py-1.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                Timeline · {events.length} clip · {snapshots.length} screen
              </span>
              <span className="text-slate-500 dark:text-slate-400 font-mono truncate hidden sm:inline">
                Spazio Play · ←/→ ±2s · S Screen · L Loop · 1–9 / QWE / GYRB Tag
              </span>
            </div>

            <div className="flex gap-2">
              <div className="w-20 shrink-0 space-y-1 pt-3.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                <div className="h-4 flex items-center truncate">{ownTeamName.replace(/\s*\(Demo\)/i, '')}</div>
                <div className="h-4 flex items-center truncate">{opponentTeamName.replace(/\s*\(Demo\)/i, '')}</div>
                <div className="h-4 flex items-center text-amber-700 dark:text-amber-400">Screen</div>
              </div>

              <div className="flex-1 min-w-0 relative select-none">
                {/* Righello */}
                <div
                  className="h-3.5 relative border-b border-slate-200 dark:border-slate-700 cursor-pointer"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    handleSeek(((e.clientX - rect.left) / rect.width) * timelineMaxSec);
                  }}
                >
                  {rulerTicks.map((t) => (
                    <span
                      key={t}
                      className="absolute top-0 text-[9px] font-mono tabular-nums text-slate-400 leading-none -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
                      style={{ left: `${(t / timelineMaxSec) * 100}%` }}
                    >
                      {formatTime(t)}
                    </span>
                  ))}
                </div>

                <div className="space-y-1 pt-0.5 relative">
                  {(['PROPRIA', 'AVVERSARIA'] as const).map((side) => (
                    <div
                      key={side}
                      className="h-4 rounded bg-slate-100 dark:bg-[#0B1120] border border-slate-200/80 dark:border-slate-800 relative overflow-hidden cursor-pointer"
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        handleSeek(((e.clientX - rect.left) / rect.width) * timelineMaxSec);
                      }}
                    >
                      {events
                        .filter((ev) => ev.team === side)
                        .map((ev) => {
                          const leftPct = (ev.startSec / timelineMaxSec) * 100;
                          const widthPct = Math.max(
                            2,
                            ((ev.endSec - ev.startSec) / timelineMaxSec) * 100,
                          );
                          const isActive = ev.id === activeClipId;
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              title={`${ev.id} · ${ev.phase} (${formatTime(ev.startSec)}–${formatTime(ev.endSec)})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handlePlayClip(ev, true);
                              }}
                              className={`absolute top-0.5 bottom-0.5 rounded-sm transition-opacity ${
                                isActive ? 'ring-2 ring-amber-400 z-10' : 'opacity-90 hover:opacity-100'
                              }`}
                              style={{
                                left: `${leftPct}%`,
                                width: `${widthPct}%`,
                                backgroundColor: ev.color || (ev.outcome === 'NEGATIVO' ? '#DC2626' : '#0D9488'),
                              }}
                            />
                          );
                        })}
                    </div>
                  ))}

                  {/* Corsia Screenshot annotati */}
                  <div
                    className="h-4 rounded bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50 relative cursor-pointer"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      handleSeek(((e.clientX - rect.left) / rect.width) * timelineMaxSec);
                    }}
                  >
                    {snapshots.map((snap) => {
                      const leftPct = Math.max(1, Math.min(99, (snap.timeSec / timelineMaxSec) * 100));
                      return (
                        <button
                          key={snap.id}
                          type="button"
                          title={`${snap.id} · ${snap.label} (${formatTime(snap.timeSec)})`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleJumpSnapshot(snap);
                          }}
                          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-sm flex items-center justify-center shadow border border-slate-950/50 hover:scale-125 transition-transform z-10"
                          style={{ left: `${leftPct}%`, backgroundColor: snap.color || '#FACC15' }}
                        >
                          <Camera className="w-2.5 h-2.5 text-slate-950" />
                        </button>
                      );
                    })}
                  </div>

                  {/* Playhead */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-amber-500 pointer-events-none z-20"
                    style={{ left: `${playheadPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* PANNELLO TAG SLIM AFFIANCATO AL VIDEO (5 categorie sempre visibili senza scroll) */}
        {railOpen && (
          <section className="relative md:w-[310px] lg:w-[368px] xl:w-[420px] shrink-0 min-h-0 max-h-[42vh] md:max-h-none rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111927] p-2.5 flex flex-col gap-1.5 overflow-hidden">
            {/* Header rail */}
            <div className="shrink-0 flex items-center justify-between gap-1 pb-1 border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0 flex items-baseline gap-1.5">
                <h2 className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight whitespace-nowrap">
                  Tag Live
                </h2>
                <span className="text-[9px] font-mono text-slate-400 truncate">
                  {tagMode === 'instant' ? '1-click auto' : 'IN/OUT'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowTagEditor(true)}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded whitespace-nowrap shrink-0"
              >
                <Settings2 className="w-3 h-3" />
                Modifica
              </button>
            </div>

            {/* Controlli rapidi compatti (2 righe) */}
            <div className="shrink-0 space-y-1">
              <div className="grid grid-cols-12 gap-1">
                <div className="col-span-7 flex bg-slate-100 dark:bg-[#0B1120] p-0.5 rounded-md">
                  <button
                    type="button"
                    onClick={() => {
                      setTeam('PROPRIA');
                      setPlayerId('');
                    }}
                    className={`flex-1 py-0.5 text-[9.5px] font-semibold rounded transition-colors truncate px-1 ${
                      team === 'PROPRIA'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {ownTeamName.replace(/\s*\(Demo\)/i, '').slice(0, 8)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTeam('AVVERSARIA');
                      setPlayerId('');
                    }}
                    className={`flex-1 py-0.5 text-[9.5px] font-semibold rounded transition-colors truncate px-1 ${
                      team === 'AVVERSARIA'
                        ? 'bg-red-700 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {opponentTeamName.replace(/\s*\(Demo\)/i, '').slice(0, 8)}
                  </button>
                </div>

                <div className="col-span-5 flex bg-slate-100 dark:bg-[#0B1120] p-0.5 rounded-md">
                  <button
                    type="button"
                    onClick={() => {
                      setTagMode('instant');
                      setOpenRecording(null);
                    }}
                    className={`flex-1 py-0.5 text-[9.5px] font-semibold rounded transition-colors ${
                      tagMode === 'instant'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    1c
                  </button>
                  <button
                    type="button"
                    onClick={() => setTagMode('toggle')}
                    className={`flex-1 py-0.5 text-[9.5px] font-semibold rounded transition-colors ${
                      tagMode === 'toggle'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    I/O
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-0.5">
                {(['AUTO', 'POSITIVO', 'NEGATIVO', 'NEUTRO'] as const).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => setOutcomeOverride(o)}
                    className={`flex-1 py-0.5 text-[9.5px] font-semibold rounded border transition-colors ${
                      outcomeOverride === o
                        ? o === 'POSITIVO'
                          ? 'bg-teal-700 text-white border-teal-700'
                          : o === 'NEGATIVO'
                            ? 'bg-red-700 text-white border-red-700'
                            : 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white dark:bg-[#0B1120] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {o === 'AUTO' ? 'Auto' : o === 'POSITIVO' ? '+' : o === 'NEGATIVO' ? '−' : '='}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-12 gap-1">
                <select
                  value={playerId}
                  onChange={(e) => setPlayerId(e.target.value)}
                  aria-label="Giocatore"
                  className="col-span-8 px-1.5 py-0.5 text-[10px] bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded"
                >
                  <option value="">Tutta la squadra</option>
                  {teamPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.jersey} {p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowZonePopover((v) => !v)}
                  className={`col-span-4 inline-flex items-center justify-center gap-0.5 px-1 py-0.5 text-[10px] font-medium rounded border truncate ${
                    showZonePopover
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-white dark:bg-[#0B1120] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title={`Zona attiva: ${zone}`}
                >
                  <MapPin className="w-2.5 h-2.5 shrink-0" />
                  <span className="truncate">Zona</span>
                </button>
              </div>
            </div>

            {/* Tab compatti solo su schermi stretti (< md) */}
            <div className="shrink-0 flex md:hidden items-center gap-1 overflow-x-auto pb-0.5">
              {TAG_CATEGORY_ORDER.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMobileCategory(cat)}
                  className={`px-2 py-0.5 text-[10px] font-semibold rounded whitespace-nowrap border ${
                    mobileCategory === cat
                      ? 'bg-slate-900 dark:bg-teal-700 text-white border-transparent'
                      : 'bg-slate-100 dark:bg-[#0B1120] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {TAG_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>

            {/* 5 CATEGORIE impilate in griglie 2-col compatissime (tutte visibili senza scroll!) */}
            <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-0.5">
              {TAG_CATEGORY_ORDER.map((cat) => {
                const catButtons = tagButtons.filter((b) => b.category === cat);
                const catCount = catButtons.reduce((sum, b) => sum + (phaseCounts[b.label] ?? 0), 0);
                const hiddenOnMobile = mobileCategory !== cat ? 'hidden md:block' : 'block';
                return (
                  <div
                    key={cat}
                    className={`${hiddenOnMobile} rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200/80 dark:border-slate-800 p-1 space-y-1`}
                  >
                    <div className="flex items-center justify-between gap-1 px-0.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 truncate">
                        {TAG_CATEGORY_LABELS[cat]}
                      </span>
                      <span className="text-[9px] font-mono tabular-nums text-slate-400 shrink-0">
                        {catCount}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {catButtons.length === 0 ? (
                        <span className="col-span-2 text-[9px] text-slate-400 px-1">—</span>
                      ) : (
                        catButtons.map((btn, idx) => {
                          const count = phaseCounts[btn.label] ?? 0;
                          const isRecording = openRecording?.btn.id === btn.id;
                          // Se dispari e ultimo elemento, occupa tutta la riga per simmetria pulita
                          const spanFull = catButtons.length % 2 === 1 && idx === catButtons.length - 1;
                          return (
                            <button
                              key={btn.id}
                              type="button"
                              onClick={() => triggerTagButton(btn)}
                              title={`${btn.label} (${btn.key}) · -${btn.preRollSec}s / +${btn.postRollSec}s`}
                              className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-left text-white font-semibold shadow-xs transition-transform active:scale-[0.97] hover:brightness-110 min-w-0 ${
                                spanFull ? 'col-span-2' : ''
                              } ${isRecording ? 'ring-2 ring-red-500' : ''}`}
                              style={{ backgroundColor: btn.color }}
                            >
                              <span className="text-[9.5px] font-mono bg-black/25 px-1.5 py-0.5 rounded leading-none shrink-0">
                                {btn.key}
                              </span>
                              <span className="text-[11px] leading-tight truncate flex-1">
                                {btn.label}
                              </span>
                              <span className="text-[9.5px] font-mono tabular-nums opacity-90 shrink-0">
                                {isRecording ? '•' : count}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCaptureSnapshot}
              className="shrink-0 w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[10.5px] font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
              Salva screen [S]
            </button>

            {/* Popover Zona galleggiante dentro/accanto al rail (zero shift!) */}
            {showZonePopover && (
              <div className="absolute right-1 top-[104px] z-40 w-[230px] space-y-1 p-2 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 shadow-2xl">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-600 dark:text-slate-300">
                  <span className="truncate font-semibold">{zone}</span>
                  <button
                    type="button"
                    onClick={() => setShowZonePopover(false)}
                    className="text-slate-400 hover:text-slate-900 dark:hover:text-white ml-2"
                  >
                    Chiudi
                  </button>
                </div>
                <ZonePitchSvg
                  selectedZone={zone}
                  onSelectZone={(z) => {
                    setZone(z);
                    setShowZonePopover(false);
                  }}
                  showDots={false}
                />
              </div>
            )}
          </section>
        )}
      </div>

      {/* DRAWER INFERIORE A SCOMPARSA: non spinge mai via il video durante il tagging */}
      {drawerOpen && (
        <>
          <div
            className="absolute inset-0 z-30 bg-slate-950/35"
            onClick={() => setDrawerOpen(false)}
          />
          <section className="absolute inset-x-0 bottom-0 z-40 max-h-[68%] flex flex-col rounded-t-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111927] shadow-2xl overflow-hidden">
            <div className="shrink-0 px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-[#0B1120] p-0.5 rounded-lg">
                {(
                  [
                    { id: 'playlist', label: `Playlist (${events.length})`, icon: Grid },
                    { id: 'snapshots', label: `Screenshot (${snapshots.length})`, icon: Camera },
                    { id: 'reel', label: 'Video riepilogativo', icon: Video },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBottomTab(t.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                        bottomTab === t.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 ml-auto">
                {bottomTab === 'playlist' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cerca..."
                  className="pl-8 pr-2 py-1 text-xs bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 rounded-md w-36"
                />
              </div>
              <select
                value={teamFilter}
                onChange={(e) => setTeamFilter(e.target.value as 'ALL' | TeamSide)}
                className="px-2 py-1 text-xs bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 rounded-md"
              >
                <option value="ALL">Tutte</option>
                <option value="PROPRIA">{ownTeamName}</option>
                <option value="AVVERSARIA">{opponentTeamName}</option>
              </select>
              <select
                value={outcomeFilter}
                onChange={(e) => setOutcomeFilter(e.target.value as 'ALL' | EventOutcome)}
                className="px-2 py-1 text-xs bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 rounded-md"
              >
                <option value="ALL">Tutti esiti</option>
                <option value="POSITIVO">Riuscito</option>
                <option value="NEGATIVO">Critico</option>
                <option value="NEUTRO">Neutro</option>
              </select>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md"
              >
                <Download className="w-3.5 h-3.5" />
                JSON
              </button>
            </div>
                )}
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Chiudi pannello"
                  className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto">
        {/* TAB 1: PLAYLIST */}
        {bottomTab === 'playlist' && (
          filteredEvents.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Nessuna clip registrata. Premi un pulsante colorato nella Code Window per salvare automaticamente.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="px-3 py-2">ID / Time</th>
                    <th className="px-3 py-2">Squadra</th>
                    <th className="px-3 py-2">Tag / Esito</th>
                    <th className="px-3 py-2">Titolo (modificabile)</th>
                    <th className="px-3 py-2">Zona</th>
                    <th className="px-3 py-2">Classe</th>
                    <th className="px-3 py-2 text-right">Azioni</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredEvents.map((ev) => (
                    <tr
                      key={ev.id}
                      className={
                        ev.id === activeClipId
                          ? 'bg-teal-50/70 dark:bg-teal-900/20'
                          : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                      }
                    >
                      <td className="px-3 py-2 font-mono whitespace-nowrap">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">{ev.id}</div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {formatTime(ev.startSec)}–{formatTime(ev.endSec)}
                        </div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {ev.team === 'PROPRIA'
                          ? ownTeamName.replace(/\s*\(Demo\)/i, '')
                          : opponentTeamName.replace(/\s*\(Demo\)/i, '')}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle"
                          style={{ backgroundColor: ev.color || '#0D9488' }}
                        />
                        <span className="font-semibold text-slate-900 dark:text-white">{ev.phase}</span>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {OUTCOME_LABELS[ev.outcome]}
                        </div>
                      </td>
                      <td className="px-3 py-2 min-w-[200px]">
                        <input
                          type="text"
                          value={ev.label}
                          onChange={(e) => onUpdateEvent({ ...ev, label: e.target.value })}
                          className="w-full px-1.5 py-0.5 text-xs font-medium bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-[#0B1120] border border-transparent focus:border-slate-300 dark:focus:border-slate-600 rounded"
                        />
                        <input
                          type="text"
                          value={ev.note}
                          placeholder="+ aggiungi nota osservata..."
                          onChange={(e) => onUpdateEvent({ ...ev, note: e.target.value })}
                          className="w-full px-1.5 py-0.5 text-[11px] text-slate-500 dark:text-slate-400 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-[#0B1120] border border-transparent focus:border-slate-300 dark:focus:border-slate-600 rounded"
                        />
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {ev.zone ?? '—'}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] whitespace-nowrap">
                        <div className={EPISTEMIC_COLORS[ev.epistemicType]}>{ev.epistemicType}</div>
                        <div className="text-slate-500">{ev.status}</div>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handlePlayClip(ev, false)}
                            title="Riproduci"
                            className="p-1.5 text-teal-700 dark:text-teal-400 border border-slate-200 dark:border-slate-700 rounded hover:bg-teal-50 dark:hover:bg-teal-900/30"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlayClip(ev, true)}
                            title="Loop"
                            className="p-1.5 text-amber-700 dark:text-amber-400 border border-slate-200 dark:border-slate-700 rounded hover:bg-amber-50 dark:hover:bg-amber-900/30"
                          >
                            <Repeat className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEvent(ev.id)}
                            aria-label={`Elimina clip ${ev.id}`}
                            className="p-1.5 text-slate-500 hover:text-red-600 dark:hover:text-red-400 border border-slate-200 dark:border-slate-700 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* TAB 2: SCREENSHOT ANNOTATI SALVATI */}
        {bottomTab === 'snapshots' && (
          <div className="p-4">
            {snapshots.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                <Camera className="w-8 h-8 mx-auto text-slate-400" />
                <p>Nessuno screenshot annotato salvato.</p>
                <p>
                  Disegna sul video o sul campo (Faro, Frecce, Zone) e premi{' '}
                  <strong className="font-mono">Screen [S]</strong> per fissarlo nella timeline e nel video riepilogativo.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {snapshots.map((snap) => (
                  <article
                    key={snap.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => handleJumpSnapshot(snap)}
                      className="relative aspect-video bg-black overflow-hidden text-left group"
                    >
                      {snap.imageDataUrl && (
                        <img
                          src={snap.imageDataUrl}
                          alt={snap.label}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                        />
                      )}
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/75 font-mono text-[10px] text-amber-300 font-semibold">
                        {snap.id} · {formatTime(snap.timeSec, true)}
                      </span>
                    </button>
                    <div className="p-3 space-y-2 text-xs">
                      <input
                        type="text"
                        value={snap.label}
                        onChange={(e) => onUpdateSnapshot({ ...snap, label: e.target.value })}
                        className="w-full px-2 py-1 text-xs font-semibold bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 rounded"
                      />
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <label className="inline-flex items-center gap-1 font-mono">
                          Pausa:
                          <input
                            type="number"
                            min={1}
                            max={10}
                            step={0.5}
                            value={snap.holdSec}
                            onChange={(e) =>
                              onUpdateSnapshot({
                                ...snap,
                                holdSec: Math.max(1, Number(e.target.value) || 3),
                              })
                            }
                            className="w-12 px-1 py-0.5 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 rounded text-center"
                          />
                          s
                        </label>
                        <div className="flex items-center gap-1">
                          {snap.imageDataUrl && (
                            <a
                              href={snap.imageDataUrl}
                              download={`${snap.id.toLowerCase()}.jpg`}
                              className="inline-flex items-center gap-1 px-2 py-1 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Download className="w-3 h-3" />
                              PNG/JPG
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteSnapshot(snap.id)}
                            aria-label={`Elimina ${snap.id}`}
                            className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: GENERA VIDEO RIEPILOGATIVO SCARICABILE */}
        {bottomTab === 'reel' && (
          <div className="p-5 space-y-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Esporta video riepilogativo (tutto nel browser, zero upload)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                  Unisce automaticamente in un unico file <strong>.webm</strong> (compatibile con Chrome, Edge, VLC e condivisione):
                  copertina iniziale, <strong>{events.length} clip taggate</strong> con grafiche in sovrimpressione e{' '}
                  <strong>{snapshots.length} screenshot annotati</strong>: l'azione si ferma nel momento esatto dello screenshot e poi riparte.
                  {!videoUrl && ' Senza un MP4 aperto genera comunque uno storyboard video scaricabile.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeTitleCard}
                    onChange={(e) => setIncludeTitleCard(e.target.checked)}
                    className="accent-teal-600"
                  />
                  Includi copertina gara
                </label>

                {isExportingReel ? (
                  <button
                    type="button"
                    onClick={() => reelAbortRef.current?.abort()}
                    className="px-4 py-2 text-xs font-semibold text-white bg-red-700 hover:bg-red-600 rounded-md"
                  >
                    Annulla rendering
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleGenerateReel}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md"
                  >
                    <Video className="w-4 h-4" />
                    Genera video riepilogativo
                  </button>
                )}
              </div>
            </div>

            {isExportingReel && (
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-slate-700 dark:text-slate-300 truncate">
                    {reelProgress.label}
                  </span>
                  <span className="font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                    {reelProgress.percent}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-teal-600 transition-all duration-150"
                    style={{ width: `${reelProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {reelError && (
              <p className="text-xs text-red-700 dark:text-red-400 font-medium">{reelError}</p>
            )}

            {reelUrl && !isExportingReel && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-teal-700 dark:text-teal-400">
                    Pronto: {reelFilename}
                  </span>
                  <a
                    href={reelUrl}
                    download={reelFilename}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 rounded-md"
                  >
                    <Download className="w-4 h-4" />
                    Scarica video riepilogativo
                  </a>
                </div>
                <video
                  src={reelUrl}
                  controls
                  className="w-full max-w-3xl rounded-lg border border-slate-300 dark:border-slate-700 bg-black"
                />
              </div>
            )}
          </div>
        )}
            </div>
          </section>
        </>
      )}

      {/* Modale anteprima screenshot fullscreen quando non c'è video */}
      {activeSnapshotPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85"
          onClick={() => setActiveSnapshotPreview(null)}
        >
          <div
            className="max-w-4xl w-full rounded-xl overflow-hidden bg-[#0B1120] border border-slate-700 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-2.5 flex items-center justify-between text-xs text-white border-b border-slate-800">
              <span className="font-mono">
                {activeSnapshotPreview.id} · {formatTime(activeSnapshotPreview.timeSec)} ·{' '}
                {activeSnapshotPreview.label}
              </span>
              <button
                type="button"
                onClick={() => setActiveSnapshotPreview(null)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {activeSnapshotPreview.imageDataUrl && (
              <img
                src={activeSnapshotPreview.imageDataUrl}
                alt={activeSnapshotPreview.label}
                className="w-full h-auto block"
              />
            )}
          </div>
        </div>
      )}

      {/* Modale personalizzazione pulsanti tag */}
      {showTagEditor && (
        <TagEditorModal
          buttons={tagButtons}
          onSave={(next) => {
            onSaveTagButtons(next);
            showToast('Pulsanti tag personalizzati salvati');
          }}
          onReset={() => {
            onResetTagButtons();
            showToast('Pulsanti tag ripristinati');
          }}
          onClose={() => setShowTagEditor(false)}
        />
      )}
    </div>
  );
};
