import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  CoachProfile,
  DataStatus,
  EPISTEMIC_COLORS,
  EpistemicType,
  PlayerProfile,
  TeamCardNote,
  TeamSide,
} from '../types';

interface MatchAnalysisViewProps {
  ownTeamName: string;
  opponentTeamName: string;
  notes: TeamCardNote[];
  onAddNote: (note: TeamCardNote) => void;
  onDeleteNote: (id: string) => void;
  playerProfiles: PlayerProfile[];
  onAddPlayerProfile: (profile: PlayerProfile) => void;
  onDeletePlayerProfile: (id: string) => void;
  coachProfiles: CoachProfile[];
  onUpdateCoachProfile: (profile: CoachProfile) => void;
}

type SubTab = 'squadra' | 'giocatori' | 'allenatore';

const AREAS: AnalysisArea[] = [
  'TATTICA',
  'TECNICA',
  'FISICA',
  'PSICOLOGICA_OSSERVABILE',
];

export const MatchAnalysisView: React.FC<MatchAnalysisViewProps> = ({
  ownTeamName,
  opponentTeamName,
  notes,
  onAddNote,
  onDeleteNote,
  playerProfiles,
  onAddPlayerProfile,
  onDeletePlayerProfile,
  coachProfiles,
  onUpdateCoachProfile,
}) => {
  const [subTab, setSubTab] = useState<SubTab>('squadra');
  const [activeTeam, setActiveTeam] = useState<TeamSide>('AVVERSARIA');

  // Form nota squadra
  const [formArea, setFormArea] = useState<AnalysisArea>('TATTICA');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteType, setNoteType] = useState<EpistemicType>('FATTO');
  const [noteSource, setNoteSource] = useState('');
  const [noteStatus, setNoteStatus] = useState<DataStatus>('SIMULATO');

  // Form giocatore chiave
  const [jersey, setJersey] = useState(9);
  const [pName, setPName] = useState('');
  const [pRole, setPRole] = useState('ATT');
  const [pFoot, setPFoot] = useState<PlayerProfile['preferredFoot']>('NON VALUTABILE');
  const [pStrength, setPStrength] = useState('');
  const [pVuln, setPVuln] = useState('');
  const [pBehavior, setPBehavior] = useState('');
  const [pTask, setPTask] = useState('');
  const [pSource, setPSource] = useState('');

  const activeTeamName = activeTeam === 'PROPRIA' ? ownTeamName : opponentTeamName;
  const teamNotes = notes.filter((n) => n.team === activeTeam);
  const teamPlayers = playerProfiles.filter((p) => p.team === activeTeam);
  const activeCoach =
    coachProfiles.find((c) => c.team === activeTeam) ??
    ({
      team: activeTeam,
      name: activeTeam === 'PROPRIA' ? 'Allenatore Propria' : 'Allenatore Avversaria',
      baseSystem: '',
      inPossessionShape: '',
      outOfPossessionShape: '',
      pressingTriggers: '',
      substitutionsPattern: '',
      setPiecesNotes: '',
      gameStateManagement: '',
      source: 'Compilazione manuale',
      status: 'VERIFICATO',
    } as CoachProfile);

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    onAddNote({
      id: `TN-${Date.now()}`,
      team: activeTeam,
      area: formArea,
      title: noteTitle.trim(),
      content: noteContent.trim(),
      epistemicType: noteType,
      source: noteSource.trim() || 'Osservazione manuale da verificare',
      status: noteStatus,
    });
    setNoteTitle('');
    setNoteContent('');
    setNoteSource('');
  };

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    onAddPlayerProfile({
      id: `PP-${Date.now()}`,
      team: activeTeam,
      jersey: Math.max(1, Math.min(99, jersey || 1)),
      name: pName.trim(),
      role: pRole,
      preferredFoot: pFoot,
      keyStrength: pStrength.trim() || 'NON VALUTABILE',
      vulnerability: pVuln.trim() || 'NON VALUTABILE',
      observableBehavior: pBehavior.trim() || 'Nessun comportamento osservato finora.',
      tacticalTask: pTask.trim() || 'Da definire nel piano partita.',
      source: pSource.trim() || 'Osservazione video manuale',
      status: pSource.trim() ? 'VERIFICATO' : 'SIMULATO',
    });
    setPName('');
    setPStrength('');
    setPVuln('');
    setPBehavior('');
    setPTask('');
    setPSource('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            03 · Match analysis · Squadre, giocatori chiave e allenatore
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Analisi {activeTeamName}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start">
          {/* Switch squadra */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTeam('AVVERSARIA')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTeam === 'AVVERSARIA'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opponentTeamName}
            </button>
            <button
              type="button"
              onClick={() => setActiveTeam('PROPRIA')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTeam === 'PROPRIA'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ownTeamName}
            </button>
          </div>

          {/* Switch livello analisi */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(
              [
                { id: 'squadra', label: 'Squadra (4 aree)' },
                { id: 'giocatori', label: 'Giocatori chiave' },
                { id: 'allenatore', label: 'Allenatore' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  subTab === tab.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TAB 1: SQUADRA (4 AREE) */}
      {subTab === 'squadra' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {AREAS.map((area) => {
              const items = teamNotes.filter((n) => n.area === area);
              return (
                <section
                  key={area}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col"
                >
                  <div className="pb-3 border-b border-slate-100 flex items-baseline justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      {AREA_LABELS[area]}
                    </h2>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {items.length} voci
                    </span>
                  </div>

                  {area === 'PSICOLOGICA_OSSERVABILE' && (
                    <p className="mt-3 text-xs text-slate-500">
                      Solo comportamenti osservabili (postura, richiami, gesti, reazioni post-perdita).
                      Mai diagnosi o tratti di personalità.
                    </p>
                  )}

                  <div className="mt-4 divide-y divide-slate-100 flex-1">
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-500 py-4">
                        Nessuna voce registrata. Stato attuale: NON VALUTABILE.
                      </p>
                    ) : (
                      items.map((item) => (
                        <article key={item.id} className="py-3 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                <span
                                  className={`font-mono font-semibold ${EPISTEMIC_COLORS[item.epistemicType]}`}
                                >
                                  {item.epistemicType}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{item.status}</span>
                              </div>
                              <h3 className="mt-1 text-sm font-semibold text-slate-900">
                                {item.title}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteNote(item.id)}
                              aria-label={`Elimina nota ${item.title}`}
                              className="p-1 text-slate-400 hover:text-red-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {item.content}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            Fonte: {item.source}
                          </p>
                        </article>
                      ))
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Aggiungi osservazione squadra ({activeTeamName})
            </h2>
            <form onSubmit={handleAddNote} className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600">Area</span>
                <select
                  value={formArea}
                  onChange={(e) => setFormArea(e.target.value as AnalysisArea)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {AREAS.map((a) => (
                    <option key={a} value={a}>
                      {AREA_LABELS[a]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600">Classe</span>
                <select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value as EpistemicType)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="FATTO">FATTO</option>
                  <option value="MISURA">MISURA</option>
                  <option value="INFERENZA">INFERENZA</option>
                  <option value="RACCOMANDAZIONE">RACCOMANDAZIONE</option>
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600">Stato</span>
                <select
                  value={noteStatus}
                  onChange={(e) => setNoteStatus(e.target.value as DataStatus)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="VERIFICATO">VERIFICATO</option>
                  <option value="SIMULATO">SIMULATO</option>
                  <option value="NON VALUTABILE">NON VALUTABILE</option>
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600">Fonte (es. EV-002)</span>
                <input
                  type="text"
                  value={noteSource}
                  onChange={(e) => setNoteSource(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <label className="md:col-span-4 block">
                <span className="text-xs font-medium text-slate-600">Titolo</span>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <label className="md:col-span-6 block">
                <span className="text-xs font-medium text-slate-600">Contenuto</span>
                <input
                  type="text"
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: GIOCATORI CHIAVE */}
      {subTab === 'giocatori' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {teamPlayers.length === 0 ? (
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
                Nessun giocatore chiave registrato per {activeTeamName}. Usa il modulo sotto per aggiungere una scheda individuale.
              </div>
            ) : (
              teamPlayers.map((p) => (
                <article
                  key={p.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-800">
                          #{p.jersey}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{p.role}</span>
                        <span aria-hidden="true">·</span>
                        <span>Piede: {p.preferredFoot}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{p.status}</span>
                      </div>
                      <h2 className="mt-1 text-base font-semibold text-slate-900">{p.name}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePlayerProfile(p.id)}
                      aria-label={`Elimina profilo ${p.name}`}
                      className="p-1 text-slate-400 hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <dl className="space-y-2 text-xs">
                    <div>
                      <dt className="font-semibold text-slate-700">Punto di forza osservato</dt>
                      <dd className="text-slate-600 mt-0.5 leading-relaxed">{p.keyStrength}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-700">Vulnerabilità / leva tattica</dt>
                      <dd className="text-slate-600 mt-0.5 leading-relaxed">{p.vulnerability}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-700">
                        Comportamento osservabile (no diagnosi)
                      </dt>
                      <dd className="text-slate-600 mt-0.5 leading-relaxed">
                        {p.observableBehavior}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-700">Indicazione piano partita</dt>
                      <dd className="text-slate-900 font-medium mt-0.5 leading-relaxed">
                        {p.tacticalTask}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                    Fonte: {p.source}
                  </p>
                </article>
              ))
            )}
          </div>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Nuova scheda giocatore chiave ({activeTeamName})
            </h2>
            <form onSubmit={handleAddPlayer} className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <label className="md:col-span-1 block">
                <span className="text-xs font-medium text-slate-600">N°</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={jersey}
                  onChange={(e) => setJersey(Number(e.target.value) || 1)}
                  className="mt-1 w-full px-2 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </label>
              <label className="md:col-span-4 block">
                <span className="text-xs font-medium text-slate-600">Nome / Etichetta</span>
                <input
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Es. Mezzala destra #8"
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <label className="md:col-span-2 block">
                <span className="text-xs font-medium text-slate-600">Ruolo</span>
                <select
                  value={pRole}
                  onChange={(e) => setPRole(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {['POR', 'TD', 'DC', 'TS', 'MED', 'CC', 'ED', 'ES', 'AD', 'AS', 'TRQ', 'ATT'].map(
                    (r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <label className="md:col-span-2 block">
                <span className="text-xs font-medium text-slate-600">Piede preferito</span>
                <select
                  value={pFoot}
                  onChange={(e) => setPFoot(e.target.value as PlayerProfile['preferredFoot'])}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  <option value="NON VALUTABILE">NON VALUTABILE</option>
                  <option value="Destro">Destro</option>
                  <option value="Sinistro">Sinistro</option>
                  <option value="Ambidestro">Ambidestro</option>
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600">Fonte (es. EV-003)</span>
                <input
                  type="text"
                  value={pSource}
                  onChange={(e) => setPSource(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>

              <label className="md:col-span-6 block">
                <span className="text-xs font-medium text-slate-600">Punto di forza osservato</span>
                <input
                  type="text"
                  value={pStrength}
                  onChange={(e) => setPStrength(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <label className="md:col-span-6 block">
                <span className="text-xs font-medium text-slate-600">Vulnerabilità da sfruttare</span>
                <input
                  type="text"
                  value={pVuln}
                  onChange={(e) => setPVuln(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <label className="md:col-span-5 block">
                <span className="text-xs font-medium text-slate-600">
                  Comportamento osservabile
                </span>
                <input
                  type="text"
                  value={pBehavior}
                  onChange={(e) => setPBehavior(e.target.value)}
                  placeholder="Solo gesti, posture, richiami (no diagnosi)."
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <label className="md:col-span-5 block">
                <span className="text-xs font-medium text-slate-600">
                  Indicazione / marcatura
                </span>
                <input
                  type="text"
                  value={pTask}
                  onChange={(e) => setPTask(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </label>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Salva
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: ALLENATORE */}
      {subTab === 'allenatore' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Profilo tattico-decisionale allenatore ({activeTeamName})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Basato esclusivamente su scelte tattiche, sistemi, cambi e pattern osservabili.
              </p>
            </div>
            <select
              value={activeCoach.status}
              onChange={(e) =>
                onUpdateCoachProfile({
                  ...activeCoach,
                  status: e.target.value as DataStatus,
                })
              }
              aria-label="Stato scheda allenatore"
              className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white"
            >
              <option value="SIMULATO">SIMULATO</option>
              <option value="VERIFICATO">VERIFICATO</option>
              <option value="NON VALUTABILE">NON VALUTABILE</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Nome allenatore</span>
              <input
                type="text"
                value={activeCoach.name}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, name: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Sistema di gioco base</span>
              <input
                type="text"
                value={activeCoach.baseSystem}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, baseSystem: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">Struttura in possesso</span>
              <textarea
                rows={2}
                value={activeCoach.inPossessionShape}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, inPossessionShape: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg leading-relaxed"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Struttura in non possesso</span>
              <textarea
                rows={2}
                value={activeCoach.outOfPossessionShape}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, outOfPossessionShape: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg leading-relaxed"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">Trigger di pressing osservati</span>
              <textarea
                rows={2}
                value={activeCoach.pressingTriggers}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, pressingTriggers: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg leading-relaxed"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Pattern su palle inattive</span>
              <textarea
                rows={2}
                value={activeCoach.setPiecesNotes}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, setPiecesNotes: e.target.value })
                }
                className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg leading-relaxed"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Cambi e rotazioni ricorrenti
              </span>
              <textarea
                rows={2}
                value={activeCoach.substitutionsPattern}
                onChange={(e) =>
                  onUpdateCoachProfile({
                    ...activeCoach,
                    substitutionsPattern: e.target.value,
                  })
                }
                className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg leading-relaxed"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600">
                Gestione vantaggio / svantaggio osservata
              </span>
              <textarea
                rows={2}
                value={activeCoach.gameStateManagement}
                onChange={(e) =>
                  onUpdateCoachProfile({
                    ...activeCoach,
                    gameStateManagement: e.target.value,
                  })
                }
                className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg leading-relaxed"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Fonte / Partite osservate</span>
            <input
              type="text"
              value={activeCoach.source}
              onChange={(e) =>
                onUpdateCoachProfile({ ...activeCoach, source: e.target.value })
              }
              className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>
        </section>
      )}
    </div>
  );
};
