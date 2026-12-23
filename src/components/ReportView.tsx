import React, { useState } from 'react';
import { Download, Printer, Plus, Trash2 } from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  EPISTEMIC_COLORS,
  EpistemicType,
  Finding,
  KpiRecord,
  TeamSide,
} from '../types';

interface ReportViewProps {
  kpis: KpiRecord[];
  findings: Finding[];
  onAddFinding: (finding: Finding) => void;
  onDeleteFinding: (id: string) => void;
}

export const ReportView: React.FC<ReportViewProps> = ({
  kpis,
  findings,
  onAddFinding,
  onDeleteFinding,
}) => {
  const [title, setTitle] = useState('');
  const [statement, setStatement] = useState('');
  const [epistemicType, setEpistemicType] = useState<EpistemicType>('RACCOMANDAZIONE');
  const [area, setArea] = useState<AnalysisArea>('TATTICA');
  const [team, setTeam] = useState<TeamSide>('PROPRIA');
  const [source, setSource] = useState('');

  const handleAddFinding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !statement.trim()) return;
    onAddFinding({
      id: `F-${String(findings.length + 1).padStart(3, '0')}`,
      title: title.trim(),
      statement: statement.trim(),
      epistemicType,
      source: source.trim() || 'Analisi manuale (SIMULATO)',
      area,
      team,
      status: 'SIMULATO',
      linkedEventIds: [],
    });
    setTitle('');
    setStatement('');
    setSource('');
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      '# Report Match Analysis Pro',
      '',
      '> Nota metodologica: i dati di prova sono marcati `SIMULATO`. Dove la copertura video non basta è indicato `NON VALUTABILE`.',
      '',
      '## KPI',
      '',
    ];
    for (const k of kpis) {
      const val =
        k.status === 'NON VALUTABILE' || k.value === null
          ? 'NON VALUTABILE'
          : `${k.value}${k.unit}`;
      lines.push(
        `- **${k.name}** (${k.team === 'PROPRIA' ? 'Propria' : 'Avversaria'} · ${AREA_LABELS[k.area]}): \`${val}\` [${k.status}]`,
        `  - Definizione: ${k.definition}`,
        `  - Denominatore: ${k.denominator} (N=${k.sampleSizeN})`,
        `  - Fonte: ${k.source}`,
      );
    }
    lines.push('', '## Finding e raccomandazioni', '');
    for (const f of findings) {
      lines.push(
        `- **[${f.epistemicType}] ${f.title}** (${f.status})`,
        `  - ${f.statement}`,
        `  - Fonte: ${f.source}`,
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'report-match-analysis.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">
            R5 · KPI, finding e report · Tracciabilità completa
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
            KPI verificabili e report partita
          </h1>
        </div>
        <div className="flex items-center gap-2 no-print self-start">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Esporta Markdown
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Stampa / PDF
          </button>
        </div>
      </div>

      {/* Tabella KPI con definizione, denominatore, fonte e N */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            KPI con definizione, denominatore, fonte e N
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 font-medium">
                <th className="px-4 py-3 whitespace-nowrap">Indicatore</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Valore</th>
                <th className="px-4 py-3">Definizione</th>
                <th className="px-4 py-3">Denominatore / N</th>
                <th className="px-4 py-3">Fonte</th>
                <th className="px-4 py-3 whitespace-nowrap">Stato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {kpis.map((kpi) => {
                const isNA = kpi.status === 'NON VALUTABILE' || kpi.value === null;
                return (
                  <tr key={kpi.id} className="align-top hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{kpi.name}</div>
                      <div className="text-slate-500 mt-0.5">
                        {kpi.team === 'PROPRIA' ? 'Propria' : 'Avversaria'} ·{' '}
                        {AREA_LABELS[kpi.area]}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {isNA ? (
                        <span className="text-slate-500 font-medium">NON VALUTABILE</span>
                      ) : (
                        <span className="text-sm font-semibold text-slate-900">
                          {kpi.value}
                          {kpi.unit}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs leading-relaxed">
                      {kpi.definition}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs leading-relaxed">
                      <div>{kpi.denominator}</div>
                      <div className="font-mono text-slate-500 mt-0.5 tabular-nums">
                        N = {kpi.sampleSizeN}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs">{kpi.source}</td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      <span
                        className={
                          kpi.status === 'NON VALUTABILE'
                            ? 'text-slate-500'
                            : 'text-amber-800 font-medium'
                        }
                      >
                        {kpi.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Finding e Raccomandazioni */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-900">
            Finding e raccomandazioni
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {findings.length} elementi
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {findings.map((f) => (
            <article key={f.id} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono text-slate-600">{f.id}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-mono font-semibold ${
                      EPISTEMIC_COLORS[f.epistemicType]
                    }`}
                  >
                    {f.epistemicType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{f.team === 'PROPRIA' ? 'Propria' : 'Avversaria'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{AREA_LABELS[f.area]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{f.status}</span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">{f.statement}</p>
                <p className="mt-1 text-[11px] text-slate-500">Fonte: {f.source}</p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteFinding(f.id)}
                aria-label={`Elimina finding ${f.id}`}
                className="no-print p-1 text-slate-400 hover:text-red-700 rounded transition-colors shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>

        <form
          onSubmit={handleAddFinding}
          className="no-print pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3"
        >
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
            <span className="text-xs font-medium text-slate-600">Squadra</span>
            <select
              value={team}
              onChange={(e) => setTeam(e.target.value as TeamSide)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="PROPRIA">Propria squadra</option>
              <option value="AVVERSARIA">Avversaria</option>
            </select>
          </label>
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600">Area</span>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value as AnalysisArea)}
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {(Object.keys(AREA_LABELS) as AnalysisArea[]).map((a) => (
                <option key={a} value={a}>
                  {AREA_LABELS[a]}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600">Fonte</span>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="Es. EV-003"
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>
          <label className="md:col-span-4 block">
            <span className="text-xs font-medium text-slate-600">Titolo finding</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sintesi operativa"
              className="mt-1 w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </label>
          <label className="md:col-span-6 block">
            <span className="text-xs font-medium text-slate-600">Affermazione</span>
            <input
              type="text"
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder="Descrivi il dato o la raccomandazione collegata alla fonte."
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
