import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  CoachProfile,
  DataStatus,
  EPISTEMIC_COLORS,
  EpistemicType,
  MatchMeta,
  PlayerProfile,
  TeamCardNote,
  TeamSide,
} from '../types';
import { FormationPitchSvg } from './TacticalPitchSvg';

interface MatchAnalysisViewProps {
  meta: MatchMeta;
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
  meta,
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
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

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
  const activeFormation =
    activeTeam === 'PROPRIA' ? meta.ownFormation : meta.opponentFormation;
  const teamNotes = notes.filter((n) => n.team === activeTeam);
  const teamPlayers = playerProfiles.filter((p) => p.team === activeTeam);
  const activeCoach =
    coachProfiles.find((c) => c.team === activeTeam) ??
    ({
      team: activeTeam,
      name: activeTeam === 'PROPRIA' ? meta.ownCoach : meta.opponentCoach,
      baseSystem: activeFormation,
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
    const newProfile: PlayerProfile = {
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
    };
    onAddPlayerProfile(newProfile);
    setSelectedProfileId(newProfile.id);
    setPName('');
    setPStrength('');
    setPVuln('');
    setPBehavior('');
    setPTask('');
    setPSource('');
  };

  const inputCls =
    'mt-1 w-full px-2.5 py-2 text-xs bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            03 · Dossier Match analysis · Lavagna moduli · Profili giocatori e allenatore
          </p>
          <h1 className="mt-1 text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Dossier {activeTeamName}{' '}
            <span className="font-mono text-base font-medium text-slate-500 dark:text-slate-400">
              {activeFormation}
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          {/* Switch squadra */}
          <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800/80 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setActiveTeam('AVVERSARIA');
                setSelectedProfileId(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTeam === 'AVVERSARIA'
                  ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opponentTeamName}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTeam('PROPRIA');
                setSelectedProfileId(null);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTeam === 'PROPRIA'
                  ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {ownTeamName}
            </button>
          </div>

          {/* Switch livello dossier */}
          <div className="flex items-center gap-1 bg-slate-200/70 dark:bg-slate-800/80 p-1 rounded-lg">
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
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  subTab === tab.id
                    ? 'bg-slate-900 dark:bg-teal-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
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
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {AREAS.map((area) => {
              const items = teamNotes.filter((n) => n.area === area);
              return (
                <section
                  key={area}
                  className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="px-5 py-3 bg-slate-50 dark:bg-[#0B1120] border-b border-slate-200 dark:border-slate-800 flex items-baseline justify-between">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {AREA_LABELS[area]}
                    </h2>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {items.length} voci
                    </span>
                  </div>

                  <div className="p-5 flex-1 divide-y divide-slate-100 dark:divide-slate-800/80">
                    {area === 'PSICOLOGICA_OSSERVABILE' && (
                      <p className="pb-3 text-[11px] text-slate-500 dark:text-slate-400">
                        Solo comportamenti osservabili (postura, gesti, richiami, reazioni
                        post-perdita). Mai diagnosi.
                      </p>
                    )}
                    {items.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                        Nessuna voce registrata. Stato attuale: NON VALUTABILE.
                      </p>
                    ) : (
                      items.map((item) => (
                        <article key={item.id} className="py-3 first:pt-0 last:pb-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                <span
                                  className={`font-mono font-semibold ${EPISTEMIC_COLORS[item.epistemicType]}`}
                                >
                                  {item.epistemicType}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">{item.status}</span>
                              </div>
                              <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                                {item.title}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() => onDeleteNote(item.id)}
                              aria-label={`Elimina nota ${item.title}`}
                              className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {item.content}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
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

          <section className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Aggiungi osservazione squadra ({activeTeamName})
            </h2>
            <form onSubmit={handleAddNote} className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Area</span>
                <select
                  value={formArea}
                  onChange={(e) => setFormArea(e.target.value as AnalysisArea)}
                  className={inputCls}
                >
                  {AREAS.map((a) => (
                    <option key={a} value={a}>
                      {AREA_LABELS[a]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Classe
                </span>
                <select
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value as EpistemicType)}
                  className={inputCls}
                >
                  <option value="FATTO">FATTO</option>
                  <option value="MISURA">MISURA</option>
                  <option value="INFERENZA">INFERENZA</option>
                  <option value="RACCOMANDAZIONE">RACCOMANDAZIONE</option>
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Stato</span>
                <select
                  value={noteStatus}
                  onChange={(e) => setNoteStatus(e.target.value as DataStatus)}
                  className={inputCls}
                >
                  <option value="VERIFICATO">VERIFICATO</option>
                  <option value="SIMULATO">SIMULATO</option>
                  <option value="NON VALUTABILE">NON VALUTABILE</option>
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Fonte (es. EV-002)
                </span>
                <input
                  type="text"
                  value={noteSource}
                  onChange={(e) => setNoteSource(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="md:col-span-4 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Titolo
                </span>
                <input
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="md:col-span-6 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Contenuto
                </span>
                <input
                  type="text"
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  className={inputCls}
                />
              </label>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: GIOCATORI CHIAVE + LAVAGNA MODULI */}
      {subTab === 'giocatori' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Lavagna tattica interattiva */}
            <div className="xl:col-span-5 space-y-2">
              <FormationPitchSvg
                formation={activeFormation}
                teamName={activeTeamName}
                accentColor={activeTeam === 'PROPRIA' ? 'blue' : 'crimson'}
                profiles={teamPlayers}
                selectedProfileId={selectedProfileId}
                onSelectProfile={setSelectedProfileId}
              />
              <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1">
                Clicca un giocatore evidenziato sulla lavagna per focalizzare la relativa scheda
                di scouting.
              </p>
            </div>

            {/* Schede dossier giocatori */}
            <div className="xl:col-span-7 space-y-4">
              {teamPlayers.length === 0 ? (
                <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Nessun giocatore chiave registrato per {activeTeamName}. Usa il modulo sotto per
                  aggiungere una scheda individuale.
                </div>
              ) : (
                teamPlayers.map((p) => {
                  const isSelected = selectedProfileId === p.id;
                  return (
                    <article
                      key={p.id}
                      onClick={() => setSelectedProfileId(p.id)}
                      className={`bg-white dark:bg-[#111927] border rounded-xl p-5 space-y-3 cursor-pointer transition-colors ${
                        isSelected
                          ? 'border-amber-500 ring-1 ring-amber-400/60'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              #{p.jersey}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{p.role}</span>
                            <span aria-hidden="true">·</span>
                            <span>Piede: {p.preferredFoot}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{p.status}</span>
                          </div>
                          <h2 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                            {p.name}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeletePlayerProfile(p.id);
                          }}
                          aria-label={`Elimina profilo ${p.name}`}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="font-semibold text-teal-700 dark:text-teal-400">
                            Punto di forza osservato
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                            {p.keyStrength}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-red-700 dark:text-red-400">
                            Vulnerabilità / leva tattica
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                            {p.vulnerability}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-slate-700 dark:text-slate-200">
                            Comportamento osservabile
                          </p>
                          <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                            {p.observableBehavior}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-slate-700 dark:text-slate-200">
                            Compito / marcatura
                          </p>
                          <p className="text-slate-900 dark:text-white font-medium mt-0.5 leading-relaxed">
                            {p.tacticalTask}
                          </p>
                        </div>
                      </div>

                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                        Fonte: {p.source}
                      </p>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          <section className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Nuova scheda giocatore chiave ({activeTeamName})
            </h2>
            <form onSubmit={handleAddPlayer} className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <label className="md:col-span-1 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">N°</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={jersey}
                  onChange={(e) => setJersey(Number(e.target.value) || 1)}
                  className={`${inputCls} font-mono`}
                />
              </label>
              <label className="md:col-span-4 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nome / Etichetta
                </span>
                <input
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Es. Mezzala destra #8"
                  className={inputCls}
                />
              </label>
              <label className="md:col-span-2 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Ruolo
                </span>
                <select
                  value={pRole}
                  onChange={(e) => setPRole(e.target.value)}
                  className={inputCls}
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
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Piede
                </span>
                <select
                  value={pFoot}
                  onChange={(e) => setPFoot(e.target.value as PlayerProfile['preferredFoot'])}
                  className={inputCls}
                >
                  <option value="NON VALUTABILE">NON VALUTABILE</option>
                  <option value="Destro">Destro</option>
                  <option value="Sinistro">Sinistro</option>
                  <option value="Ambidestro">Ambidestro</option>
                </select>
              </label>
              <label className="md:col-span-3 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Fonte (es. EV-003)
                </span>
                <input
                  type="text"
                  value={pSource}
                  onChange={(e) => setPSource(e.target.value)}
                  className={inputCls}
                />
              </label>

              <label className="md:col-span-6 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Punto di forza osservato
                </span>
                <input
                  type="text"
                  value={pStrength}
                  onChange={(e) => setPStrength(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="md:col-span-6 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Vulnerabilità da sfruttare
                </span>
                <input
                  type="text"
                  value={pVuln}
                  onChange={(e) => setPVuln(e.target.value)}
                  className={inputCls}
                />
              </label>
              <label className="md:col-span-5 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Comportamento osservabile
                </span>
                <input
                  type="text"
                  value={pBehavior}
                  onChange={(e) => setPBehavior(e.target.value)}
                  placeholder="Solo gesti, posture, richiami (no diagnosi)."
                  className={inputCls}
                />
              </label>
              <label className="md:col-span-5 block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Indicazione / marcatura
                </span>
                <input
                  type="text"
                  value={pTask}
                  onChange={(e) => setPTask(e.target.value)}
                  className={inputCls}
                />
              </label>
              <div className="md:col-span-2 flex items-end">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Salva
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 3: MATRICE ALLENATORE */}
      {subTab === 'allenatore' && (
        <section className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Matrice decisionale allenatore · {activeTeamName}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Basata esclusivamente su scelte tattiche, sistemi, cambi e pattern osservabili.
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
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 rounded-md"
            >
              <option value="SIMULATO">SIMULATO</option>
              <option value="VERIFICATO">VERIFICATO</option>
              <option value="NON VALUTABILE">NON VALUTABILE</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Nome allenatore
              </span>
              <input
                type="text"
                value={activeCoach.name}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, name: e.target.value })
                }
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Sistema di gioco base
              </span>
              <input
                type="text"
                value={activeCoach.baseSystem}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, baseSystem: e.target.value })
                }
                className={`${inputCls} font-mono`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Struttura in possesso
              </span>
              <textarea
                rows={3}
                value={activeCoach.inPossessionShape}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, inPossessionShape: e.target.value })
                }
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Struttura in non possesso
              </span>
              <textarea
                rows={3}
                value={activeCoach.outOfPossessionShape}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, outOfPossessionShape: e.target.value })
                }
                className={inputCls}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Trigger di pressing osservati
              </span>
              <textarea
                rows={2}
                value={activeCoach.pressingTriggers}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, pressingTriggers: e.target.value })
                }
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Pattern su palle inattive
              </span>
              <textarea
                rows={2}
                value={activeCoach.setPiecesNotes}
                onChange={(e) =>
                  onUpdateCoachProfile({ ...activeCoach, setPiecesNotes: e.target.value })
                }
                className={inputCls}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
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
                className={inputCls}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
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
                className={inputCls}
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Fonte / Partite osservate
            </span>
            <input
              type="text"
              value={activeCoach.source}
              onChange={(e) =>
                onUpdateCoachProfile({ ...activeCoach, source: e.target.value })
              }
              className={inputCls}
            />
          </label>
        </section>
      )}
    </div>
  );
};
