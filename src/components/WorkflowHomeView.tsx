import React from 'react';
import { ArrowRight, CheckCircle2, Circle } from 'lucide-react';
import {
  CAMERA_LABELS,
  CoachProfile,
  EventTag,
  Finding,
  MatchMeta,
  MatchPlanItem,
  NavTab,
  PlayerProfile,
  TeamCardNote,
} from '../types';

interface WorkflowHomeViewProps {
  meta: MatchMeta;
  onUpdateMeta: (next: MatchMeta) => void;
  events: EventTag[];
  notes: TeamCardNote[];
  playerProfiles: PlayerProfile[];
  coachProfiles: CoachProfile[];
  findings: Finding[];
  matchPlan: MatchPlanItem[];
  onNavigate: (tab: NavTab) => void;
}

export const WorkflowHomeView: React.FC<WorkflowHomeViewProps> = ({
  meta,
  onUpdateMeta,
  events,
  notes,
  playerProfiles,
  coachProfiles,
  findings,
  matchPlan,
  onNavigate,
}) => {
  const verifiedEvents = events.filter((e) => e.status === 'VERIFICATO').length;
  const hasRealMatchSetup =
    !meta.ownTeam.includes('(Demo)') && !meta.opponentTeam.includes('(Demo)');
  const hasEnoughTags = events.length >= 5;
  const hasMatchAnalysis = notes.length >= 4 && playerProfiles.length >= 2 && coachProfiles.length >= 2;
  const hasMatchPlan = matchPlan.length >= 2 && findings.length >= 1;

  const coreDone = [hasRealMatchSetup, hasEnoughTags, hasMatchAnalysis, hasMatchPlan].filter(
    Boolean,
  ).length;
  const progressPct = Math.round((coreDone / 4) * 100);

  const steps: Array<{
    num: string;
    title: string;
    description: string;
    statusText: string;
    done: boolean;
    tab: NavTab;
    cta: string;
  }> = [
    {
      num: '01',
      title: 'Imposta partita, moduli e sorgente video',
      description:
        'Definisci squadre, allenatori, moduli e tipo di ripresa così i KPI sanno cosa è valutabile.',
      statusText: hasRealMatchSetup ? 'Configurata' : 'Modalità Demo',
      done: hasRealMatchSetup,
      tab: 'home',
      cta: 'Compila sotto',
    },
    {
      num: '02',
      title: 'Video analisi: timeline, telestrazione e tagging',
      description:
        'Apri un MP4 locale, disegna linee/zone sul fermo immagine, usa la timeline multi-traccia e salva clip con scorciatoie.',
      statusText: `${events.length} clip (${verifiedEvents} verificate)`,
      done: hasEnoughTags,
      tab: 'video',
      cta: 'Apri Video',
    },
    {
      num: '03',
      title: 'Scouting squadra, lavagna moduli e allenatore',
      description:
        'Dossier strutturato sulle 4 aree, lavagna tattica interattiva dei giocatori chiave e matrice decisionale del tecnico.',
      statusText: `${playerProfiles.length} giocatori · ${notes.length} note`,
      done: hasMatchAnalysis,
      tab: 'analisi',
      cta: 'Apri Match analysis',
    },
    {
      num: '04',
      title: 'KPI automatici, mappe zone e Briefing spogliatoio',
      description:
        'KPI calcolati dai tag con denominatore/fonte/N, mappa zone, grafico esiti per fase ed export stampa/PDF.',
      statusText: `${matchPlan.length} indicazioni · ${findings.length} finding`,
      done: hasMatchPlan,
      tab: 'report',
      cta: 'Apri Briefing',
    },
    {
      num: '05',
      title: 'Tracking 2D automatico (opzionale · camera larga)',
      description:
        'Modulo separato per pitch-replay / Google Colab GPU. Non è necessario per il flusso quotidiano.',
      statusText:
        meta.cameraType === 'CAMERA_LARGA_FISSA' ? 'Consigliato per questa ripresa' : 'Opzionale',
      done: false,
      tab: 'tracking',
      cta: 'Apri Tracking',
    },
  ];

  const inputClass =
    'mt-1 w-full px-3 py-2 text-sm bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600';

  return (
    <div className="space-y-6">
      {/* Banner gara stile workstation club */}
      <section className="rounded-xl bg-[#0B1120] text-white border border-slate-800 p-6 lg:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3 min-w-0">
            <p className="text-xs text-slate-400 font-medium">
              {meta.competition} · {meta.matchDate} · {CAMERA_LABELS[meta.cameraType]}
            </p>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <div className="flex items-baseline gap-2.5">
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white">
                  {meta.ownTeam}
                </h1>
                <span className="font-mono text-sm text-teal-400 tabular-nums">
                  {meta.ownFormation}
                </span>
              </div>
              <span className="font-mono text-sm text-slate-500">vs</span>
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl lg:text-3xl font-bold tracking-tight text-slate-200">
                  {meta.opponentTeam}
                </span>
                <span className="font-mono text-sm text-slate-400 tabular-nums">
                  {meta.opponentFormation}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              Panchine: <span className="text-slate-200">{meta.ownCoach}</span> vs{' '}
              <span className="text-slate-200">{meta.opponentCoach}</span>
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:min-w-[260px]">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-400">Avanzamento preparazione</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {coreDone}/4 ({progressPct}%)
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-teal-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('video')}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-500 rounded-md transition-colors whitespace-nowrap"
              >
                Video analisi
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="px-3.5 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
              >
                Briefing
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Strip metriche sintetiche reali (derived live) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        {[
          { label: 'Clip in playlist', value: events.length, sub: `${verifiedEvents} verificate` },
          { label: 'Giocatori schede', value: playerProfiles.length, sub: 'Profili chiave' },
          { label: 'Osservazioni 4 aree', value: notes.length, sub: 'Propria + Avversaria' },
          { label: 'Voci piano partita', value: matchPlan.length, sub: `${findings.length} finding collegati` },
        ].map((kpi) => (
          <div key={kpi.label} className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {kpi.value}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{kpi.sub}</p>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Percorso operativo 5 passi */}
        <section className="xl:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800/80">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Flusso di lavoro consigliato
            </h2>
          </div>
          {steps.map((s) => (
            <div
              key={s.num}
              className="px-5 py-3.5 flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                {s.done ? (
                  <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{s.num}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      {s.statusText}
                    </span>
                  </div>
                  <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {s.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {s.description}
                  </p>
                </div>
              </div>
              {s.num !== '01' && (
                <button
                  type="button"
                  onClick={() => onNavigate(s.tab)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md whitespace-nowrap shrink-0"
                >
                  {s.cta}
                </button>
              )}
            </div>
          ))}
        </section>

        {/* Scheda configurazione gara */}
        <section className="xl:col-span-6 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              01. Scheda partita in preparazione
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Aggiorna i moduli (es. 1-4-3-3) per allineare automaticamente la lavagna tattica.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Propria squadra
              </span>
              <input
                type="text"
                value={meta.ownTeam}
                onChange={(e) => onUpdateMeta({ ...meta, ownTeam: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Squadra avversaria
              </span>
              <input
                type="text"
                value={meta.opponentTeam}
                onChange={(e) => onUpdateMeta({ ...meta, opponentTeam: e.target.value })}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Modulo propria
              </span>
              <input
                type="text"
                value={meta.ownFormation}
                onChange={(e) => onUpdateMeta({ ...meta, ownFormation: e.target.value })}
                placeholder="1-4-3-3"
                className={`${inputClass} font-mono`}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Modulo avversaria
              </span>
              <input
                type="text"
                value={meta.opponentFormation}
                onChange={(e) => onUpdateMeta({ ...meta, opponentFormation: e.target.value })}
                placeholder="1-4-4-2"
                className={`${inputClass} font-mono`}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Allenatore propria
              </span>
              <input
                type="text"
                value={meta.ownCoach}
                onChange={(e) => onUpdateMeta({ ...meta, ownCoach: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Allenatore avversario
              </span>
              <input
                type="text"
                value={meta.opponentCoach}
                onChange={(e) => onUpdateMeta({ ...meta, opponentCoach: e.target.value })}
                className={inputClass}
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Competizione / Giornata
              </span>
              <input
                type="text"
                value={meta.competition}
                onChange={(e) => onUpdateMeta({ ...meta, competition: e.target.value })}
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Data partita
              </span>
              <input
                type="date"
                value={meta.matchDate}
                onChange={(e) => onUpdateMeta({ ...meta, matchDate: e.target.value })}
                className={`${inputClass} font-mono`}
              />
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Tipo di sorgente video
            </span>
            <select
              value={meta.cameraType}
              onChange={(e) =>
                onUpdateMeta({
                  ...meta,
                  cameraType: e.target.value as MatchMeta['cameraType'],
                })
              }
              className={inputClass}
            >
              {(Object.keys(CAMERA_LABELS) as MatchMeta['cameraType'][]).map((key) => (
                <option key={key} value={key}>
                  {CAMERA_LABELS[key]}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Obiettivi dell’analisi
            </span>
            <textarea
              rows={2}
              value={meta.contextNote}
              onChange={(e) => onUpdateMeta({ ...meta, contextNote: e.target.value })}
              className={inputClass}
            />
          </label>
        </section>
      </div>
    </div>
  );
};
