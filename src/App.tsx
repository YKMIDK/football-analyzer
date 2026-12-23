import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  ClipboardList,
  Film,
  ListChecks,
  Menu,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  INITIAL_EVENTS,
  INITIAL_FINDINGS,
  INITIAL_KPIS,
  INITIAL_PLAYERS,
  INITIAL_TEAM_NOTES,
} from './data/demoData';
import {
  EventTag,
  Finding,
  KpiRecord,
  NavTab,
  PlayerRef,
  TeamCardNote,
} from './types';
import { ReplayView } from './components/ReplayView';
import { VideoTagView } from './components/VideoTagView';
import { EventsView } from './components/EventsView';
import { TeamCardsView } from './components/TeamCardsView';
import { ReportView } from './components/ReportView';

const STORAGE_KEY = 'match-analysis-pro-state-v1';

interface PersistedState {
  players: PlayerRef[];
  events: EventTag[];
  notes: TeamCardNote[];
  findings: Finding[];
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        players: INITIAL_PLAYERS,
        events: INITIAL_EVENTS,
        notes: INITIAL_TEAM_NOTES,
        findings: INITIAL_FINDINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      players: Array.isArray(parsed.players) && parsed.players.length > 0 ? parsed.players : INITIAL_PLAYERS,
      events: Array.isArray(parsed.events) ? parsed.events : INITIAL_EVENTS,
      notes: Array.isArray(parsed.notes) ? parsed.notes : INITIAL_TEAM_NOTES,
      findings: Array.isArray(parsed.findings) ? parsed.findings : INITIAL_FINDINGS,
    };
  } catch {
    return {
      players: INITIAL_PLAYERS,
      events: INITIAL_EVENTS,
      notes: INITIAL_TEAM_NOTES,
      findings: INITIAL_FINDINGS,
    };
  }
}

const NAV_ITEMS: Array<{
  id: NavTab;
  code: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'replay', code: 'R1', label: 'Replay 2D', icon: Activity },
  { id: 'eventi', code: 'R2', label: 'Modello eventi', icon: ListChecks },
  { id: 'video', code: 'R3', label: 'Video e clip', icon: Film },
  { id: 'schede', code: 'R4', label: 'Schede squadra', icon: ClipboardList },
  { id: 'report', code: 'R5', label: 'KPI e report', icon: BarChart3 },
];

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavTab>('replay');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [players, setPlayers] = useState<PlayerRef[]>(() => loadState().players);
  const [events, setEvents] = useState<EventTag[]>(() => loadState().events);
  const [notes, setNotes] = useState<TeamCardNote[]>(() => loadState().notes);
  const [findings, setFindings] = useState<Finding[]>(() => loadState().findings);
  const [kpis] = useState<KpiRecord[]>(INITIAL_KPIS);

  useEffect(() => {
    try {
      const payload: PersistedState = { players, events, notes, findings };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora errori quota localStorage
    }
  }, [players, events, notes, findings]);

  const handleUpdatePlayer = (updated: PlayerRef) => {
    setPlayers((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleResetPlayers = () => {
    setPlayers(INITIAL_PLAYERS);
  };

  const handleAddEvent = (ev: EventTag) => {
    setEvents((prev) => [ev, ...prev]);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
  };

  const handleAddNote = (note: TeamCardNote) => {
    setNotes((prev) => [note, ...prev]);
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleAddFinding = (finding: Finding) => {
    setFindings((prev) => [finding, ...prev]);
  };

  const handleDeleteFinding = (id: string) => {
    setFindings((prev) => prev.filter((f) => f.id !== id));
  };

  const handleResetAll = () => {
    setPlayers(INITIAL_PLAYERS);
    setEvents(INITIAL_EVENTS);
    setNotes(INITIAL_TEAM_NOTES);
    setFindings(INITIAL_FINDINGS);
  };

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
            Dati dimostrativi marcati <span className="font-mono text-slate-700">SIMULATO</span>.
            Modifiche salvate in locale nel browser.
          </p>
          <button
            type="button"
            onClick={handleResetAll}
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

      {/* Area principale */}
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
            Nuovo tag clip
          </button>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1380px] w-full mx-auto">
          {activeTab === 'replay' && (
            <ReplayView
              players={players}
              onUpdatePlayer={handleUpdatePlayer}
              onResetPlayers={handleResetPlayers}
            />
          )}
          {activeTab === 'eventi' && (
            <EventsView events={events} onDeleteEvent={handleDeleteEvent} />
          )}
          {activeTab === 'video' && (
            <VideoTagView
              events={events}
              players={players}
              onAddEvent={handleAddEvent}
              onDeleteEvent={handleDeleteEvent}
              onOpenReplay={() => setActiveTab('replay')}
            />
          )}
          {activeTab === 'schede' && (
            <TeamCardsView
              notes={notes}
              onAddNote={handleAddNote}
              onDeleteNote={handleDeleteNote}
            />
          )}
          {activeTab === 'report' && (
            <ReportView
              kpis={kpis}
              findings={findings}
              onAddFinding={handleAddFinding}
              onDeleteFinding={handleDeleteFinding}
            />
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
