import React, { useMemo, useState } from 'react';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  CoachProfile,
  DataStatus,
  EPISTEMIC_COLORS,
  EpistemicType,
  EventTag,
  Finding,
  KpiRecord,
  MatchMeta,
  MatchPlanBucket,
  MatchPlanItem,
  PLAN_BUCKET_LABELS,
  PlayerProfile,
  TeamSide,
} from '../types';
import { ZonePitchSvg } from './TacticalPitchSvg';

interface ReportViewProps {
  meta: MatchMeta;
  events: EventTag[];
  playerProfiles: PlayerProfile[];
  coachProfiles: CoachProfile[];
  findings: Finding[];
  matchPlan: MatchPlanItem[];
  onAddFinding: (finding: Finding) => void;
  onDeleteFinding: (id: string) => void;
  onAddPlanItem: (item: MatchPlanItem) => void;
  onDeletePlanItem: (id: string) => void;
}

const BUCKETS: MatchPlanBucket[] = [
  'IN_POSSESSO',
  'NON_POSSESSO',
  'TRANSIZIONI_PIA',
];

function computeEventStatus(items: EventTag[]): DataStatus {
  if (items.length === 0) return 'NON VALUTABILE';
  return items.every((i) => i.status === 'VERIFICATO') ? 'VERIFICATO' : 'SIMULATO';
}

export const ReportView: React.FC<ReportViewProps> = ({
  meta,
  events,
  playerProfiles,
  coachProfiles,
  findings,
  matchPlan,
  onAddFinding,
  onDeleteFinding,
  onAddPlanItem,
  onDeletePlanItem,
}) => {
  const [mapTeam, setMapTeam] = useState<'ALL' | TeamSide>('ALL');

  // Finding form
  const [fTitle, setFTitle] = useState('');
  const [fStatement, setFStatement] = useState('');
  const [fType, setFType] = useState<EpistemicType>('RACCOMANDAZIONE');
  const [fArea, setFArea] = useState<AnalysisArea>('TATTICA');
  const [fTeam, setFTeam] = useState<TeamSide>('PROPRIA');
  const [fSource, setFSource] = useState('');

  // Match plan form
  const [pBucket, setPBucket] = useState<MatchPlanBucket>('IN_POSSESSO');
  const [pTitle, setPTitle] = useState('');
  const [pInstruction, setPInstruction] = useState('');
  const [pSource, setPSource] = useState('');

  const mapEvents = useMemo(
    () => (mapTeam === 'ALL' ? events : events.filter((e) => e.team === mapTeam)),
    [events, mapTeam],
  );

  // Distribuzione per fase (esiti reali)
  const phaseBreakdown = useMemo(() => {
    const grouped = new Map<string, { pos: number; neg: number; neu: number }>();
    for (const ev of mapEvents) {
      const curr = grouped.get(ev.phase) ?? { pos: 0, neg: 0, neu: 0 };
      if (ev.outcome === 'POSITIVO') curr.pos += 1;
      else if (ev.outcome === 'NEGATIVO') curr.neg += 1;
      else curr.neu += 1;
      grouped.set(ev.phase, curr);
    }
    return Array.from(grouped.entries()).map(([phase, counts]) => ({
      phase,
      ...counts,
      total: counts.pos + counts.neg + counts.neu,
    }));
  }, [mapEvents]);

  // KPI calcolati LIVE dai tag video reali / demo
  const autoKpis = useMemo<KpiRecord[]>(() => {
    const buildRatioKpi = (
      id: string,
      name: string,
      team: TeamSide,
      phaseMatch: (ev: EventTag) => boolean,
      definition: string,
      area: AnalysisArea = 'TATTICA',
    ): KpiRecord => {
      const relevant = events.filter(
        (ev) => ev.team === team && phaseMatch(ev) && ev.outcome !== 'NEUTRO',
      );
      const positives = relevant.filter((ev) => ev.outcome === 'POSITIVO').length;
      const n = relevant.length;
      return {
        id,
        name,
        value: n > 0 ? Number(((positives / n) * 100).toFixed(1)) : null,
        unit: '%',
        definition,
        denominator: `Eventi classificati Positivo/Critico (N=${n})`,
        source:
          n > 0
            ? relevant.map((r) => r.id).slice(0, 6).join(', ')
            : 'Nessun tag utile in playlist',
        sampleSizeN: n,
        status: computeEventStatus(relevant),
        team,
        area,
      };
    };

    const countKpi = (
      id: string,
      name: string,
      team: TeamSide,
      matcher: (ev: EventTag) => boolean,
      definition: string,
      area: AnalysisArea = 'TATTICA',
    ): KpiRecord => {
      const matched = events.filter((ev) => ev.team === team && matcher(ev));
      const n = matched.length;
      return {
        id,
        name,
        value: n > 0 ? n : null,
        unit: ' ep.',
        definition,
        denominator: `Episodi taggati nella playlist corrente (N=${n})`,
        source:
          n > 0
            ? matched.map((m) => m.id).slice(0, 6).join(', ')
            : 'Nessun tag registrato',
        sampleSizeN: n,
        status: computeEventStatus(matched),
        team,
        area,
      };
    };

    return [
      buildRatioKpi(
        'KPI-AUTO-01',
        'Efficacia costruzione dal basso',
        'PROPRIA',
        (ev) => ev.phase === 'Costruzione',
        'Percentuale di costruzioni taggate come Riuscite rispetto al totale (escluse Neutre).',
      ),
      buildRatioKpi(
        'KPI-AUTO-02',
        'Efficacia progressioni',
        'PROPRIA',
        (ev) => ev.phase === 'Progressione',
        'Percentuale di progressioni superando linee avversarie con esito Riuscito.',
        'TECNICA',
      ),
      buildRatioKpi(
        'KPI-AUTO-03',
        'Tenuta pressing avversario',
        'AVVERSARIA',
        (ev) => ev.phase === 'Pressing',
        'Percentuale di azioni di pressing avversarie taggate come efficaci.',
      ),
      countKpi(
        'KPI-AUTO-04',
        'Transizioni positive / negative proprie',
        'PROPRIA',
        (ev) => ev.phase === 'Transizione +' || ev.phase === 'Transizione -',
        'Numero totale di transizioni proprie taggate dalla partita o dagli highlights.',
      ),
      countKpi(
        'KPI-AUTO-05',
        'Comportamenti osservabili codificati (avversaria)',
        'AVVERSARIA',
        (ev) => ev.area === 'PSICOLOGICA_OSSERVABILE',
        'Episodi di posture, gesti o richiami osservabili (mai diagnosi).',
        'PSICOLOGICA_OSSERVABILE',
      ),
      {
        id: 'KPI-AUTO-06',
        name: 'Km percorsi e sprint totali (90 min)',
        value: null,
        unit: ' km',
        definition: 'Volume fisico cumulativo su gara intera.',
        denominator: 'Minuti giocati con GPS o camera tattica larga fissa (N=0)',
        source:
          meta.cameraType === 'CAMERA_LARGA_FISSA'
            ? 'Richiede import tracking continuo da pitch-replay'
            : 'Assente: sorgente TV/highlights non copre l’intero campo',
        sampleSizeN: 0,
        status: 'NON VALUTABILE',
        team: 'PROPRIA',
        area: 'FISICA',
      },
    ];
  }, [events, meta.cameraType]);

  const posCount = mapEvents.filter((e) => e.outcome === 'POSITIVO').length;
  const negCount = mapEvents.filter((e) => e.outcome === 'NEGATIVO').length;
  const verifiedCount = events.filter((e) => e.status === 'VERIFICATO').length;

  const handleAddFinding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fTitle.trim() || !fStatement.trim()) return;
    onAddFinding({
      id: `F-${String(findings.length + 1).padStart(3, '0')}`,
      title: fTitle.trim(),
      statement: fStatement.trim(),
      epistemicType: fType,
      source: fSource.trim() || 'Analisi manuale',
      area: fArea,
      team: fTeam,
      status: fSource.trim() ? 'VERIFICATO' : 'SIMULATO',
      linkedEventIds: [],
    });
    setFTitle('');
    setFStatement('');
    setFSource('');
  };

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pTitle.trim() || !pInstruction.trim()) return;
    onAddPlanItem({
      id: `MP-${String(matchPlan.length + 1).padStart(2, '0')}`,
      bucket: pBucket,
      title: pTitle.trim(),
      instruction: pInstruction.trim(),
      epistemicType: 'RACCOMANDAZIONE',
      source: pSource.trim() || 'Analisi video / tattica',
      status: pSource.trim() ? 'VERIFICATO' : 'SIMULATO',
    });
    setPTitle('');
    setPInstruction('');
    setPSource('');
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      `# Briefing Pre-Partita — ${meta.ownTeam} vs ${meta.opponentTeam}`,
      '',
      `- **Competizione:** ${meta.competition}`,
      `- **Data:** ${meta.matchDate}`,
      `- **Moduli:** ${meta.ownFormation} vs ${meta.opponentFormation}`,
      `- **Allenatori:** ${meta.ownCoach} vs ${meta.opponentCoach}`,
      '',
      '> Ogni affermazione è classificata come `FATTO`, `MISURA`, `INFERENZA` o `RACCOMANDAZIONE` con fonte. I dati demo sono marcati `SIMULATO`; carenze di sorgente sono marcate `NON VALUTABILE`.',
      '',
      '## Piano Partita',
      '',
    ];

    for (const bucket of BUCKETS) {
      lines.push(`### ${PLAN_BUCKET_LABELS[bucket]}`);
      const items = matchPlan.filter((i) => i.bucket === bucket);
      if (items.length === 0) {
        lines.push('- Nessuna indicazione inserita.');
      } else {
        for (const item of items) {
          lines.push(
            `- **${item.title}** [${item.epistemicType} · ${item.status}]: ${item.instruction} (Fonte: ${item.source})`,
          );
        }
      }
      lines.push('');
    }

    lines.push('## KPI calcolati dai tag video', '');
    for (const k of autoKpis) {
      const val =
        k.status === 'NON VALUTABILE' || k.value === null
          ? 'NON VALUTABILE'
          : `${k.value}${k.unit}`;
      lines.push(
        `- **${k.name}** (${k.team === 'PROPRIA' ? meta.ownTeam : meta.opponentTeam}): \`${val}\` [${k.status}] — ${k.denominator} — Fonte: ${k.source}`,
      );
    }

    lines.push('', '## Giocatori chiave', '');
    for (const p of playerProfiles) {
      lines.push(
        `- **#${p.jersey} ${p.name}** (${p.role}, ${p.team === 'PROPRIA' ? meta.ownTeam : meta.opponentTeam}): forza "${p.keyStrength}" · leva "${p.vulnerability}" · compito "${p.tacticalTask}" [${p.status}]`,
      );
    }

    lines.push('', '## Profilo allenatori', '');
    for (const c of coachProfiles) {
      lines.push(
        `- **${c.name}** (${c.baseSystem}, ${c.team === 'PROPRIA' ? meta.ownTeam : meta.opponentTeam}): possesso "${c.inPossessionShape}" · non possesso "${c.outOfPossessionShape}" · pressing "${c.pressingTriggers}" [${c.status}]`,
      );
    }

    lines.push('', '## Finding e raccomandazioni', '');
    for (const f of findings) {
      lines.push(
        `- **[${f.epistemicType}] ${f.title}** (${f.status}): ${f.statement} (Fonte: ${f.source})`,
      );
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `briefing-${meta.ownTeam.toLowerCase().replace(/\s+/g, '-')}-vs-${meta.opponentTeam.toLowerCase().replace(/\s+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inputCls =
    'mt-1 w-full px-2.5 py-2 text-xs bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600';

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            04 · Briefing pre-gara · Mappa zone · Distribuzione fasi · KPI tracciabili
          </p>
          <h1 className="mt-1 text-xl lg:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Briefing: {meta.ownTeam} vs {meta.opponentTeam}
          </h1>
        </div>
        <div className="flex items-center gap-2 no-print self-start">
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-md whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Markdown
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Stampa / PDF
          </button>
        </div>
      </div>

      {/* Strip metriche sintetiche reali */}
      <section className="print-surface grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        {[
          { label: 'Clip analizzate', value: events.length, note: `${verifiedCount} verificate` },
          { label: 'Eventi riusciti', value: posCount, note: 'Esito positivo (filtro attivo)' },
          { label: 'Eventi critici', value: negCount, note: 'Da correggere / sfruttare' },
          { label: 'Giocatori / Indicazioni', value: `${playerProfiles.length} / ${matchPlan.length}`, note: `${findings.length} finding registrati` },
        ].map((item) => (
          <div key={item.label} className="px-5 py-3.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {item.value}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.note}</p>
          </div>
        ))}
      </section>

      {/* Visual analytics row: Mappa zone + Barre per fase */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <section className="print-surface xl:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Mappa concentrazione eventi per zona
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Totale clip e bilancio +Riusciti / -Critici derivato dai tag.
              </p>
            </div>
            <div className="no-print flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md text-[11px]">
              {(
                [
                  { id: 'ALL', label: 'Tutte' },
                  { id: 'PROPRIA', label: 'Propria' },
                  { id: 'AVVERSARIA', label: 'Avversaria' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMapTeam(t.id)}
                  className={`px-2 py-1 rounded font-medium transition-colors ${
                    mapTeam === t.id
                      ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <ZonePitchSvg events={mapEvents} showCounts showDots={false} />
        </section>

        <section className="print-surface xl:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 flex flex-col">
          <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Ripartizione esiti per fase di gioco
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Teal: riuscito · Rosso: critico · Ardesia: neutro (solo episodi realmente taggati)
            </p>
          </div>

          {phaseBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
              Nessun evento per il filtro selezionato.
            </p>
          ) : (
            <div className="space-y-3.5 flex-1">
              {phaseBreakdown.map((row) => {
                const posW = (row.pos / row.total) * 100;
                const negW = (row.neg / row.total) * 100;
                const neuW = (row.neu / row.total) * 100;
                return (
                  <div key={row.phase} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {row.phase}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        N={row.total} (+{row.pos} / -{row.neg} / ={row.neu})
                      </span>
                    </div>
                    <div className="h-3 w-full rounded bg-slate-100 dark:bg-[#0B1120] overflow-hidden flex">
                      {posW > 0 && (
                        <div className="bg-teal-600 h-full" style={{ width: `${posW}%` }} />
                      )}
                      {negW > 0 && (
                        <div className="bg-red-600 h-full" style={{ width: `${negW}%` }} />
                      )}
                      {neuW > 0 && (
                        <div className="bg-slate-400 h-full" style={{ width: `${neuW}%` }} />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Piano partita pre-gara */}
      <section className="print-surface bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
        <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Piano partita operativo
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
            {meta.ownFormation} vs {meta.opponentFormation} · {meta.ownCoach} vs {meta.opponentCoach}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {BUCKETS.map((bucket) => {
            const items = matchPlan.filter((i) => i.bucket === bucket);
            return (
              <div key={bucket} className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-200 dark:border-slate-800">
                  {PLAN_BUCKET_LABELS[bucket]}
                </h3>
                {items.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Nessuna indicazione inserita.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {items.map((item) => (
                      <article key={item.id} className="text-xs space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </h4>
                          <button
                            type="button"
                            onClick={() => onDeletePlanItem(item.id)}
                            aria-label={`Elimina indicazione ${item.title}`}
                            className="no-print text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {item.instruction}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {item.status} · Fonte: {item.source}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <form
          onSubmit={handleAddPlan}
          className="no-print pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Momento</span>
            <select
              value={pBucket}
              onChange={(e) => setPBucket(e.target.value as MatchPlanBucket)}
              className={inputCls}
            >
              {BUCKETS.map((b) => (
                <option key={b} value={b}>
                  {PLAN_BUCKET_LABELS[b]}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Titolo</span>
            <input
              type="text"
              value={pTitle}
              onChange={(e) => setPTitle(e.target.value)}
              placeholder="Es. Pressing sulla prima punta"
              className={inputCls}
            />
          </label>
          <label className="md:col-span-4 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Istruzione operativa
            </span>
            <input
              type="text"
              value={pInstruction}
              onChange={(e) => setPInstruction(e.target.value)}
              className={inputCls}
            />
          </label>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md"
            >
              <Plus className="w-3.5 h-3.5" />
              Aggiungi
            </button>
          </div>
          <label className="md:col-span-6 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Fonte (es. EV-001, EV-004)
            </span>
            <input
              type="text"
              value={pSource}
              onChange={(e) => setPSource(e.target.value)}
              className={inputCls}
            />
          </label>
        </form>
      </section>

      {/* KPI calcolati LIVE dai tag video */}
      <section className="print-surface bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Registro KPI tracciabili (calcolo live dai tag)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ogni numero espone definizione, denominatore, fonte e numerosità campionaria N.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] text-slate-500 dark:text-slate-400 font-semibold">
                <th className="px-4 py-2.5 whitespace-nowrap">Indicatore</th>
                <th className="px-4 py-2.5 whitespace-nowrap text-right">Valore</th>
                <th className="px-4 py-2.5">Definizione</th>
                <th className="px-4 py-2.5">Denominatore / N</th>
                <th className="px-4 py-2.5">Fonte</th>
                <th className="px-4 py-2.5 whitespace-nowrap">Stato</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {autoKpis.map((kpi) => {
                const isNA = kpi.status === 'NON VALUTABILE' || kpi.value === null;
                return (
                  <tr
                    key={kpi.id}
                    className="align-top hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">{kpi.name}</div>
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {kpi.team === 'PROPRIA' ? meta.ownTeam : meta.opponentTeam} ·{' '}
                        {AREA_LABELS[kpi.area]}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">
                      {isNA ? (
                        <span className="text-slate-500 dark:text-slate-400 font-medium">
                          NON VALUTABILE
                        </span>
                      ) : (
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {kpi.value}
                          {kpi.unit}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-xs leading-relaxed">
                      {kpi.definition}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-xs leading-relaxed">
                      <div>{kpi.denominator}</div>
                      <div className="font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        N = {kpi.sampleSizeN}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-xs font-mono text-[11px]">
                      {kpi.source}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      <span
                        className={
                          kpi.status === 'VERIFICATO'
                            ? 'text-teal-700 dark:text-teal-400 font-semibold'
                            : kpi.status === 'NON VALUTABILE'
                              ? 'text-slate-500 dark:text-slate-400'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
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
      <section className="print-surface bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Finding e raccomandazioni ({findings.length})
          </h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {findings.map((f) => (
            <article
              key={f.id}
              className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono">{f.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-mono font-semibold ${EPISTEMIC_COLORS[f.epistemicType]}`}>
                    {f.epistemicType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{f.team === 'PROPRIA' ? meta.ownTeam : meta.opponentTeam}</span>
                  <span aria-hidden="true">·</span>
                  <span>{AREA_LABELS[f.area]}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{f.status}</span>
                </div>
                <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                  {f.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {f.statement}
                </p>
                <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  Fonte: {f.source}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteFinding(f.id)}
                aria-label={`Elimina finding ${f.id}`}
                className="no-print p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>

        <form
          onSubmit={handleAddFinding}
          className="no-print pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Classe</span>
            <select
              value={fType}
              onChange={(e) => setFType(e.target.value as EpistemicType)}
              className={inputCls}
            >
              <option value="FATTO">FATTO</option>
              <option value="MISURA">MISURA</option>
              <option value="INFERENZA">INFERENZA</option>
              <option value="RACCOMANDAZIONE">RACCOMANDAZIONE</option>
            </select>
          </label>
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Squadra</span>
            <select
              value={fTeam}
              onChange={(e) => setFTeam(e.target.value as TeamSide)}
              className={inputCls}
            >
              <option value="PROPRIA">{meta.ownTeam}</option>
              <option value="AVVERSARIA">{meta.opponentTeam}</option>
            </select>
          </label>
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Area</span>
            <select
              value={fArea}
              onChange={(e) => setFArea(e.target.value as AnalysisArea)}
              className={inputCls}
            >
              {(Object.keys(AREA_LABELS) as AnalysisArea[]).map((a) => (
                <option key={a} value={a}>
                  {AREA_LABELS[a]}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-3 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Fonte</span>
            <input
              type="text"
              value={fSource}
              onChange={(e) => setFSource(e.target.value)}
              placeholder="Es. EV-002"
              className={inputCls}
            />
          </label>
          <label className="md:col-span-4 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Titolo</span>
            <input
              type="text"
              value={fTitle}
              onChange={(e) => setFTitle(e.target.value)}
              className={inputCls}
            />
          </label>
          <label className="md:col-span-6 block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Affermazione
            </span>
            <input
              type="text"
              value={fStatement}
              onChange={(e) => setFStatement(e.target.value)}
              className={inputCls}
            />
          </label>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md"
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
