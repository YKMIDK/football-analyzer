import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  ClipboardList,
  Compass,
  Film,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import {
  DEFAULT_TAG_BUTTONS,
  INITIAL_COACH_PROFILES,
  INITIAL_EVENTS,
  INITIAL_FINDINGS,
  INITIAL_MATCH_META,
  INITIAL_MATCH_PLAN,
  INITIAL_PLAYER_PROFILES,
  INITIAL_PLAYERS,
  INITIAL_SNAPSHOTS,
  INITIAL_TEAM_NOTES,
} from './data/demoData';
import {
  CoachProfile,
  EventTag,
  Finding,
  MatchMeta,
  MatchPlanItem,
  NavTab,
  PlayerProfile,
  PlayerRef,
  TagButtonDef,
  TeamCardNote,
  TimelineSnapshot,
} from './types';
import { WorkflowHomeView } from './components/WorkflowHomeView';
import { VideoTagView } from './components/VideoTagView';
import { MatchAnalysisView } from './components/MatchAnalysisView';
import { ReportView } from './components/ReportView';
import { TrackingOptionalView } from './components/TrackingOptionalView';

const STORAGE_KEY = 'match-analysis-pro-state-v4';
const THEME_KEY = 'match-analysis-pro-theme';

interface PersistedState {
  meta: MatchMeta;
  players: PlayerRef[];
  events: EventTag[];
  snapshots: TimelineSnapshot[];
  tagButtons: TagButtonDef[];
  notes: TeamCardNote[];
  playerProfiles: PlayerProfile[];
  coachProfiles: CoachProfile[];
  findings: Finding[];
  matchPlan: MatchPlanItem[];
}

function defaultState(): PersistedState {
  return {
    meta: INITIAL_MATCH_META,
    players: INITIAL_PLAYERS,
    events: INITIAL_EVENTS,
    snapshots: INITIAL_SNAPSHOTS,
    tagButtons: DEFAULT_TAG_BUTTONS,
    notes: INITIAL_TEAM_NOTES,
    playerProfiles: INITIAL_PLAYER_PROFILES,
    coachProfiles: INITIAL_COACH_PROFILES,
    findings: INITIAL_FINDINGS,
    matchPlan: INITIAL_MATCH_PLAN,
  };
}

function loadState(): PersistedState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem('match-analysis-pro-state-v3') ??
      localStorage.getItem('match-analysis-pro-state-v2');
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const base = defaultState();
    const hasCategorizedButtons =
      Array.isArray(parsed.tagButtons) &&
      parsed.tagButtons.length > 0 &&
      parsed.tagButtons.every((b) => Boolean(b && b.category));
    return {
      meta: parsed.meta ? { ...base.meta, ...parsed.meta } : base.meta,
      players: Array.isArray(parsed.players) && parsed.players.length > 0 ? parsed.players : base.players,
      events: Array.isArray(parsed.events) ? parsed.events : base.events,
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : base.snapshots,
      tagButtons: hasCategorizedButtons ? parsed.tagButtons! : base.tagButtons,
      notes: Array.isArray(parsed.notes) ? parsed.notes : base.notes,
      playerProfiles: Array.isArray(parsed.playerProfiles) ? parsed.playerProfiles : base.playerProfiles,
      coachProfiles: Array.isArray(parsed.coachProfiles) ? parsed.coachProfiles : base.coachProfiles,
      findings: Array.isArray(parsed.findings) ? parsed.findings : base.findings,
      matchPlan: Array.isArray(parsed.matchPlan) ? parsed.matchPlan : base.matchPlan,
    };
  } catch {
    return defaultState();
  }
}

function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

const NAV_ITEMS: Array<{
  id: NavTab;
  code: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', code: '01', label: 'Flusso partita', icon: Compass },
  { id: 'video', code: '02', label: 'Video analisi', icon: Film },
  { id: 'analisi', code: '03', label: 'Match analysis', icon: ClipboardList },
  { id: 'report', code: '04', label: 'KPI e Briefing', icon: BarChart3 },
  { id: 'tracking', code: '05', label: 'Tracking 2D', icon: Activity },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [state, setState] = useState<PersistedState>(() => loadState());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignora errori localStorage
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignora errori quota localStorage (es. molti screenshot in alta risoluzione)
    }
  }, [state]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const navCount = (id: NavTab): string | null => {
    if (id === 'video') return String(state.events.length);
    if (id === 'analisi') return String(state.playerProfiles.length);
    if (id === 'report') return String(state.matchPlan.length);
    if (id === 'tracking') return 'OPT';
    return null;
  };

  const handleSelectNav = (id: NavTab) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  const isVideoMode = activeTab === 'video';

  const renderSidebarContent = (onClose?: () => void, compact = false) => (
    <>
      <div
        className={`h-12 border-b border-slate-800 flex items-center ${
          compact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <span
          className={`font-bold tracking-tight text-white whitespace-nowrap ${
            compact ? 'text-xs font-mono' : 'text-[15px]'
          }`}
          title="Match Analysis Pro"
        >
          {compact ? 'MAP' : 'Match Analysis Pro'}
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi menu"
            className="p-1 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {!compact && (
        <div className="px-4 py-3 border-b border-slate-800/80 space-y-0.5">
          <p className="text-[11px] font-medium text-slate-400 truncate">
            {state.meta.matchDate} · {state.meta.ownFormation} vs {state.meta.opponentFormation}
          </p>
          <p className="text-xs font-semibold text-slate-100 leading-snug truncate">
            {state.meta.ownTeam.replace(/\s*\(Demo\)/i, '')} vs{' '}
            {state.meta.opponentTeam.replace(/\s*\(Demo\)/i, '')}
          </p>
        </div>
      )}

      <nav
        className={`flex-1 py-3 space-y-1 ${compact ? 'px-1.5' : 'px-3'}`}
        aria-label="Moduli analisi"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.id === activeTab;
          const count = navCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              title={item.label}
              className={`w-full flex items-center rounded-lg transition-colors text-left ${
                compact ? 'justify-center p-2.5' : 'gap-3 px-3 py-2.5 text-[13px]'
              } ${
                active
                  ? 'bg-teal-600/20 text-white font-semibold border border-teal-500/30'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white font-medium border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-400' : 'text-slate-400'}`} />
              {!compact && (
                <>
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                  <span
                    className={`ml-auto font-mono text-[11px] tabular-nums ${
                      active ? 'text-teal-300' : 'text-slate-500'
                    }`}
                  >
                    {count ?? item.code}
                  </span>
                </>
              )}
            </button>
          );
        })}
      </nav>

      <div
        className={`border-t border-slate-800 text-xs ${
          compact ? 'p-2 flex flex-col items-center gap-2' : 'px-4 py-3 space-y-2.5'
        }`}
      >
        <button
          type="button"
          onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          title={theme === 'dark' ? 'Modalità Chiara' : 'Modalità Studio Scuro'}
          className={`flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900/60 hover:bg-slate-800 text-slate-200 font-medium transition-colors ${
            compact ? 'p-2' : 'w-full justify-between px-3 py-2'
          }`}
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-300" />
            )}
            {!compact && (theme === 'dark' ? 'Modalità Chiara' : 'Studio Scuro')}
          </span>
          {!compact && (
            <span className="font-mono text-[10px] text-slate-400">
              {theme === 'dark' ? 'DARK' : 'LIGHT'}
            </span>
          )}
        </button>

        {!compact && (
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <span>Salvataggio locale</span>
            <button
              type="button"
              onClick={() => setState(defaultState())}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Reset demo
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div
      className={`flex bg-[#F4F6F9] dark:bg-[#0B1120] text-[#0F172A] dark:text-slate-100 transition-colors ${
        isVideoMode ? 'h-screen overflow-hidden' : 'min-h-screen'
      }`}
    >
      <aside
        className={`no-print hidden lg:flex lg:flex-col lg:shrink-0 bg-[#0B1120] border-r border-slate-800 sticky top-0 h-screen transition-all ${
          isVideoMode ? 'lg:w-14' : 'lg:w-60'
        }`}
      >
        {renderSidebarContent(undefined, isVideoMode)}
      </aside>

      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#0B1120] h-full flex flex-col border-r border-slate-800 z-10">
            {renderSidebarContent(() => setMobileMenuOpen(false), false)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col h-full">
        <header className="no-print h-12 px-3 lg:px-5 bg-white dark:bg-[#111927] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Apri menu"
              className="lg:hidden p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 truncate">
              <span className="hidden sm:inline whitespace-nowrap">Match Analysis Pro</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                {currentNav.label}
              </span>
            </div>
          </div>

          {!isVideoMode && (
            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Tagga clip
            </button>
          )}
        </header>

        <main
          className={
            isVideoMode
              ? 'flex-1 min-h-0 overflow-hidden p-2 lg:p-2.5 flex flex-col'
              : 'flex-1 p-4 lg:p-6 max-w-[1480px] w-full mx-auto'
          }
        >
          {activeTab === 'home' && (
            <WorkflowHomeView
              meta={state.meta}
              onUpdateMeta={(meta) => setState((prev) => ({ ...prev, meta }))}
              events={state.events}
              notes={state.notes}
              playerProfiles={state.playerProfiles}
              coachProfiles={state.coachProfiles}
              findings={state.findings}
              matchPlan={state.matchPlan}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'video' && (
            <VideoTagView
              meta={state.meta}
              events={state.events}
              snapshots={state.snapshots}
              tagButtons={state.tagButtons}
              playerProfiles={state.playerProfiles}
              onAddEvent={(ev) =>
                setState((prev) => ({ ...prev, events: [ev, ...prev.events] }))
              }
              onUpdateEvent={(ev) =>
                setState((prev) => ({
                  ...prev,
                  events: prev.events.map((item) => (item.id === ev.id ? ev : item)),
                }))
              }
              onDeleteEvent={(id) =>
                setState((prev) => ({
                  ...prev,
                  events: prev.events.filter((e) => e.id !== id),
                }))
              }
              onAddSnapshot={(snap) =>
                setState((prev) => ({ ...prev, snapshots: [...prev.snapshots, snap] }))
              }
              onUpdateSnapshot={(snap) =>
                setState((prev) => ({
                  ...prev,
                  snapshots: prev.snapshots.map((s) => (s.id === snap.id ? snap : s)),
                }))
              }
              onDeleteSnapshot={(id) =>
                setState((prev) => ({
                  ...prev,
                  snapshots: prev.snapshots.filter((s) => s.id !== id),
                }))
              }
              onSaveTagButtons={(tagButtons) =>
                setState((prev) => ({ ...prev, tagButtons }))
              }
              onResetTagButtons={() =>
                setState((prev) => ({ ...prev, tagButtons: DEFAULT_TAG_BUTTONS }))
              }
              onOpenTracking={() => setActiveTab('tracking')}
            />
          )}

          {activeTab === 'analisi' && (
            <MatchAnalysisView
              meta={state.meta}
              ownTeamName={state.meta.ownTeam}
              opponentTeamName={state.meta.opponentTeam}
              notes={state.notes}
              onAddNote={(note) =>
                setState((prev) => ({ ...prev, notes: [note, ...prev.notes] }))
              }
              onDeleteNote={(id) =>
                setState((prev) => ({
                  ...prev,
                  notes: prev.notes.filter((n) => n.id !== id),
                }))
              }
              playerProfiles={state.playerProfiles}
              onAddPlayerProfile={(profile) =>
                setState((prev) => ({
                  ...prev,
                  playerProfiles: [profile, ...prev.playerProfiles],
                }))
              }
              onDeletePlayerProfile={(id) =>
                setState((prev) => ({
                  ...prev,
                  playerProfiles: prev.playerProfiles.filter((p) => p.id !== id),
                }))
              }
              coachProfiles={state.coachProfiles}
              onUpdateCoachProfile={(profile) =>
                setState((prev) => {
                  const exists = prev.coachProfiles.some((c) => c.team === profile.team);
                  return {
                    ...prev,
                    coachProfiles: exists
                      ? prev.coachProfiles.map((c) =>
                          c.team === profile.team ? profile : c,
                        )
                      : [...prev.coachProfiles, profile],
                  };
                })
              }
            />
          )}

          {activeTab === 'report' && (
            <ReportView
              meta={state.meta}
              events={state.events}
              playerProfiles={state.playerProfiles}
              coachProfiles={state.coachProfiles}
              findings={state.findings}
              matchPlan={state.matchPlan}
              onAddFinding={(finding) =>
                setState((prev) => ({ ...prev, findings: [finding, ...prev.findings] }))
              }
              onDeleteFinding={(id) =>
                setState((prev) => ({
                  ...prev,
                  findings: prev.findings.filter((f) => f.id !== id),
                }))
              }
              onAddPlanItem={(item) =>
                setState((prev) => ({ ...prev, matchPlan: [...prev.matchPlan, item] }))
              }
              onDeletePlanItem={(id) =>
                setState((prev) => ({
                  ...prev,
                  matchPlan: prev.matchPlan.filter((i) => i.id !== id),
                }))
              }
            />
          )}

          {activeTab === 'tracking' && (
            <TrackingOptionalView
              players={state.players}
              onUpdatePlayer={(updated) =>
                setState((prev) => ({
                  ...prev,
                  players: prev.players.map((p) => (p.id === updated.id ? updated : p)),
                }))
              }
              onResetPlayers={() =>
                setState((prev) => ({ ...prev, players: INITIAL_PLAYERS }))
              }
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
