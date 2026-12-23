import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  ClipboardList,
  Compass,
  Film,
  Menu,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  INITIAL_COACH_PROFILES,
  INITIAL_EVENTS,
  INITIAL_FINDINGS,
  INITIAL_MATCH_META,
  INITIAL_MATCH_PLAN,
  INITIAL_PLAYER_PROFILES,
  INITIAL_PLAYERS,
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
  TeamCardNote,
} from './types';
import { WorkflowHomeView } from './components/WorkflowHomeView';
import { VideoTagView } from './components/VideoTagView';
import { MatchAnalysisView } from './components/MatchAnalysisView';
import { ReportView } from './components/ReportView';
import { TrackingOptionalView } from './components/TrackingOptionalView';

const STORAGE_KEY = 'match-analysis-pro-state-v2';

interface PersistedState {
  meta: MatchMeta;
  players: PlayerRef[];
  events: EventTag[];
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
    notes: INITIAL_TEAM_NOTES,
    playerProfiles: INITIAL_PLAYER_PROFILES,
    coachProfiles: INITIAL_COACH_PROFILES,
    findings: INITIAL_FINDINGS,
    matchPlan: INITIAL_MATCH_PLAN,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const base = defaultState();
    return {
      meta: parsed.meta ? { ...base.meta, ...parsed.meta } : base.meta,
      players: Array.isArray(parsed.players) && parsed.players.length > 0 ? parsed.players : base.players,
      events: Array.isArray(parsed.events) ? parsed.events : base.events,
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

const NAV_ITEMS: Array<{
  id: NavTab;
  code: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'home', code: '01', label: 'Flusso partita', icon: Compass },
  { id: 'video', code: '02', label: 'Video analisi', icon: Film },
  { id: 'analisi', code: '03', label: 'Match analysis', icon: ClipboardList },
  { id: 'report', code: '04', label: 'KPI e Piano', icon: BarChart3 },
  { id: 'tracking', code: '05', label: 'Tracking 2D (opt)', icon: Activity },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [state, setState] = useState<PersistedState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignora errori quota localStorage
    }
  }, [state]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const handleSelectNav = (id: NavTab) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Sidebar desktop */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-6 py-5 border-b border-slate-100">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Match Analysis Pro
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Moduli analisi">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left ${
                  active
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
                <span className="ml-auto font-mono text-[11px] text-slate-400">
                  {item.code}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="px-4 py-4 border-t border-slate-100 text-xs text-slate-500 space-y-2">
          <p className="leading-relaxed">
            Video analisi e preparazione partita guidata. I dati di prova sono marcati{' '}
            <span className="font-mono text-slate-700">SIMULATO</span>.
          </p>
          <button
            type="button"
            onClick={() => setState(defaultState())}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Ripristina demo iniziale
          </button>
        </div>
      </aside>

      {/* Drawer mobile */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <span className="text-base font-bold tracking-tight text-slate-900">
                Match Analysis Pro
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Chiudi menu"
                className="p-1 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeTab;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg text-left ${
                      active
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                    <span className="ml-auto font-mono text-[11px] text-slate-400">
                      {item.code}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Contenuto principale */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print h-14 px-4 lg:px-8 bg-white border-b border-slate-200 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Apri menu"
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="hidden sm:inline whitespace-nowrap">Match Analysis Pro</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 whitespace-nowrap">
                {currentNav.label}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('video')}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Tagga clip
          </button>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1380px] w-full mx-auto">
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
              ownTeamName={state.meta.ownTeam}
              opponentTeamName={state.meta.opponentTeam}
              events={state.events}
              playerProfiles={state.playerProfiles}
              onAddEvent={(ev) =>
                setState((prev) => ({ ...prev, events: [ev, ...prev.events] }))
              }
              onDeleteEvent={(id) =>
                setState((prev) => ({
                  ...prev,
                  events: prev.events.filter((e) => e.id !== id),
                }))
              }
              onOpenTracking={() => setActiveTab('tracking')}
            />
          )}

          {activeTab === 'analisi' && (
            <MatchAnalysisView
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
