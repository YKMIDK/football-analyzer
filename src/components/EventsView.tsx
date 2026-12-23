import React, { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import {
  AREA_LABELS,
  EPISTEMIC_COLORS,
  EpistemicType,
  EventTag,
  TeamSide,
} from '../types';

interface EventsViewProps {
  events: EventTag[];
  onDeleteEvent: (id: string) => void;
}

export const EventsView: React.FC<EventsViewProps> = ({ events, onDeleteEvent }) => {
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState<'ALL' | TeamSide>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | EpistemicType>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (teamFilter !== 'ALL' && ev.team !== teamFilter) return false;
      if (typeFilter !== 'ALL' && ev.epistemicType !== typeFilter) return false;
      if (
        q &&
        !`${ev.id} ${ev.phase} ${ev.label} ${ev.note} ${ev.source}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, query, teamFilter, typeFilter]);

  const handleExportJson = () => {
    const payload = {
      schema: 'match_analysis.models.EventTag[]',
      exportedAt: new Date().toISOString(),
      events: filtered,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'match-analysis-eventi.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            R2 · Modello dati ed eventi · Compatibile con src/match_analysis/models.py
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            Registro eventi strutturati
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <Download className="w-3.5 h-3.5" />
          Esporta JSON eventi
        </button>
      </div>

      {/* Barra filtri */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca fase, nota, ID o fonte..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(['ALL', 'PROPRIA', 'AVVERSARIA'] as const).map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setTeamFilter(val)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  teamFilter === val
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {val === 'ALL' ? 'Tutte' : val === 'PROPRIA' ? 'Propria' : 'Avversaria'}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | EpistemicType)}
            aria-label="Filtra per classificazione epistemica"
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="ALL">Tutte le classi</option>
            <option value="FATTO">FATTO</option>
            <option value="MISURA">MISURA</option>
            <option value="INFERENZA">INFERENZA</option>
            <option value="RACCOMANDAZIONE">RACCOMANDAZIONE</option>
          </select>
        </div>
      </div>

      {/* Tabella compatta */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="px-4 py-3 whitespace-nowrap">ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Finestra</th>
                <th className="px-4 py-3 whitespace-nowrap">Squadra</th>
                <th className="px-4 py-3 whitespace-nowrap">Fase / Area</th>
                <th className="px-4 py-3">Descrizione e nota</th>
                <th className="px-4 py-3 whitespace-nowrap">Classe</th>
                <th className="px-4 py-3 whitespace-nowrap">Fonte / Stato</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Azioni</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    Nessun evento corrisponde ai filtri selezionati.
                  </td>
                </tr>
              ) : (
                filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                      {ev.id}
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {ev.startSec.toFixed(1)}–{ev.endSec.toFixed(1)} s
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                      {ev.team === 'PROPRIA' ? 'Propria' : 'Avversaria'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900">{ev.phase}</div>
                      <div className="text-slate-500">{AREA_LABELS[ev.area]}</div>
                    </td>
                    <td className="px-4 py-3 max-w-sm">
                      <div className="font-medium text-slate-900">{ev.label}</div>
                      {ev.note && (
                        <div className="text-slate-600 mt-0.5 leading-relaxed">
                          {ev.note}
                        </div>
                      )}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono font-semibold whitespace-nowrap ${
                        EPISTEMIC_COLORS[ev.epistemicType]
                      }`}
                    >
                      {ev.epistemicType}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-700">{ev.source}</div>
                      <div className="font-mono text-slate-500 mt-0.5">{ev.status}</div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        aria-label={`Elimina evento ${ev.id}`}
                        className="inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
