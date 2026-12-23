import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  DataStatus,
  EPISTEMIC_COLORS,
  EpistemicType,
  TeamCardNote,
  TeamSide,
} from '../types';

interface TeamCardsViewProps {
  notes: TeamCardNote[];
  onAddNote: (note: TeamCardNote) => void;
  onDeleteNote: (id: string) => void;
}

const AREAS: AnalysisArea[] = [
  'TATTICA',
  'TECNICA',
  'FISICA',
  'PSICOLOGICA_OSSERVABILE',
];

export const TeamCardsView: React.FC<TeamCardsViewProps> = ({
  notes,
  onAddNote,
  onDeleteNote,
}) => {
  const [activeTeam, setActiveTeam] = useState<TeamSide>('PROPRIA');
  const [formArea, setFormArea] = useState<AnalysisArea>('TATTICA');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [epistemicType, setEpistemicType] = useState<EpistemicType>('FATTO');
  const [source, setSource] = useState('');
  const [status, setStatus] = useState<DataStatus>('SIMULATO');

  const teamNotes = notes.filter((n) => n.team === activeTeam);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onAddNote({
      id: `TN-${Date.now()}`,
      team: activeTeam,
      area: formArea,
      title: title.trim(),
      content: content.trim(),
      epistemicType,
      source: source.trim() || 'Osservazione manuale da verificare',
      status,
    });
    setTitle('');
    setContent('');
    setSource('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            R4 · Schede squadra · 4 aree di analisi
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Scheda {activeTeam === 'PROPRIA' ? 'propria squadra' : 'avversaria'}
          </h1>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTeam('PROPRIA')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTeam === 'PROPRIA'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Propria squadra
          </button>
          <button
            type="button"
            onClick={() => setActiveTeam('AVVERSARIA')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTeam === 'AVVERSARIA'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Avversaria
          </button>
        </div>
      </div>

      {/* Griglia 4 aree */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {AREAS.map((area) => {
          const items = teamNotes.filter((n) => n.area === area);
          return (
            <section
              key={area}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col"
            >
              <div className="pb-3 border-b border-slate-100 flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900">
                  {AREA_LABELS[area]}
                </h2>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {items.length} voci
                </span>
              </div>

              {area === 'PSICOLOGICA_OSSERVABILE' && (
                <p className="mt-3 text-xs text-slate-500">
                  Vincolo metodologico: annotare esclusivamente comportamenti osservabili
                  (gesti, richiami, postura, tempi di reazione). Mai diagnosi.
                </p>
              )}

              <div className="mt-4 divide-y divide-slate-100 flex-1">
                {items.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    Nessuna osservazione registrata per questa area. Stato: NON VALUTABILE.
                  </p>
                ) : (
                  items.map((item) => (
                    <article key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span
                              className={`font-mono font-semibold ${
                                EPISTEMIC_COLORS[item.epistemicType]
                              }`}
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
                          aria-label={`Elimina osservazione ${item.title}`}
                          className="p-1 text-slate-400 hover:text-red-700 rounded transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                        {item.content}
                      </p>
                      <p className="mt-1.5 text-[11px] text-slate-500">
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

      {/* Aggiungi nota */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          Aggiungi osservazione a {activeTeam === 'PROPRIA' ? 'Propria squadra' : 'Avversaria'}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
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
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600">Stato dato</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DataStatus)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="SIMULATO">SIMULATO</option>
              <option value="NON VALUTABILE">NON VALUTABILE</option>
              <option value="VERIFICATO">VERIFICATO</option>
            </select>
          </label>
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600">Fonte</span>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Es. EV-002 o Clip 01:12"
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>

          <label className="md:col-span-4 block">
            <span className="text-xs font-medium text-slate-600">Titolo sintetico</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Es. Scalata ritardata su cambio gioco"
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>
          <label className="md:col-span-6 block">
            <span className="text-xs font-medium text-slate-600">Contenuto</span>
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                formArea === 'PSICOLOGICA_OSSERVABILE'
                  ? 'Solo comportamento osservabile (no diagnosi).'
                  : 'Evidenza o indicazione operativa.'
              }
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Aggiungi
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
