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
      title: 'Imposta la partita e il contesto video',
      description:
        'Definisci squadre, allenatori, moduli e tipo di ripresa così il sistema sa quali KPI sono valutabili.',
      statusText: hasRealMatchSetup ? 'Configurata' : 'In modalità Demo',
      done: hasRealMatchSetup,
      tab: 'home',
      cta: 'Compila qui sotto',
    },
    {
      num: '02',
      title: 'Video analisi guidata e tagging clip',
      description:
        'Apri il video locale (TV, streaming o highlights), usa le scorciatoie da tastiera e registra fase, esito, zona ed evidenza.',
      statusText: `${events.length} clip (${verifiedEvents} verificate)`,
      done: hasEnoughTags,
      tab: 'video',
      cta: 'Apri Video analisi',
    },
    {
      num: '03',
      title: 'Analizza squadra, giocatori chiave e allenatore',
      description:
        'Compila le 4 aree tattica/tecnica/fisica/psicologica osservabile, le schede dei singoli e il profilo decisionale del tecnico.',
      statusText: `${playerProfiles.length} giocatori · ${notes.length} note`,
      done: hasMatchAnalysis,
      tab: 'analisi',
      cta: 'Apri Match analysis',
    },
    {
      num: '04',
      title: 'Verifica KPI automatici e costruisci il Piano partita',
      description:
        'I KPI di evento si calcolano automaticamente dai tuoi tag con denominatore, fonte e N; poi esporti il briefing pre-gara.',
      statusText: `${matchPlan.length} indicazioni · ${findings.length} finding`,
      done: hasMatchPlan,
      tab: 'report',
      cta: 'Apri KPI e Piano',
    },
    {
      num: '05',
      title: 'Tracking 2D automatico (solo se hai camera larga)',
      description:
        'Modulo opzionale separato per pitch-replay / Google Colab GPU. Non serve per la video analisi quotidiana.',
      statusText:
        meta.cameraType === 'CAMERA_LARGA_FISSA' ? 'Consigliato per questa ripresa' : 'Opzionale',
      done: false,
      tab: 'tracking',
      cta: 'Apri Tracking 2D',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Flusso operativo · {meta.competition} · {meta.matchDate}
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900">
          {meta.ownTeam} vs {meta.opponentTeam}
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl leading-relaxed">
          Percorso guidato passo passo per trasformare una partita TV, streaming o highlights in
          un’analisi completa di squadra, giocatori e allenatore — senza dipendere dal tracking
          automatico.
        </p>
      </div>

      {/* Percorso guidato in 5 step */}
      <section className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {steps.map((s) => (
          <div
            key={s.num}
            className="px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between hover:bg-slate-50/70 transition-colors"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              {s.done ? (
                <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono">{s.num}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-600">{s.statusText}</span>
                </div>
                <h2 className="mt-0.5 text-sm font-semibold text-slate-900">{s.title}</h2>
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed max-w-2xl">
                  {s.description}
                </p>
              </div>
            </div>

            {s.num !== '01' && (
              <button
                type="button"
                onClick={() => onNavigate(s.tab)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {s.cta}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </section>

      {/* Scheda impostazione partita */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            01. Dati della partita in preparazione
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ogni modifica è salvata automaticamente nel browser.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Propria squadra</span>
            <input
              type="text"
              value={meta.ownTeam}
              onChange={(e) => onUpdateMeta({ ...meta, ownTeam: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Squadra avversaria</span>
            <input
              type="text"
              value={meta.opponentTeam}
              onChange={(e) => onUpdateMeta({ ...meta, opponentTeam: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Competizione / Giornata</span>
            <input
              type="text"
              value={meta.competition}
              onChange={(e) => onUpdateMeta({ ...meta, competition: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Modulo propria squadra</span>
            <input
              type="text"
              value={meta.ownFormation}
              onChange={(e) => onUpdateMeta({ ...meta, ownFormation: e.target.value })}
              placeholder="Es. 1-4-3-3"
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Modulo avversaria</span>
            <input
              type="text"
              value={meta.opponentFormation}
              onChange={(e) => onUpdateMeta({ ...meta, opponentFormation: e.target.value })}
              placeholder="Es. 1-4-4-2"
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Data partita</span>
            <input
              type="date"
              value={meta.matchDate}
              onChange={(e) => onUpdateMeta({ ...meta, matchDate: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600">Allenatore propria squadra</span>
            <input
              type="text"
              value={meta.ownCoach}
              onChange={(e) => onUpdateMeta({ ...meta, ownCoach: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Allenatore avversario</span>
            <input
              type="text"
              value={meta.opponentCoach}
              onChange={(e) => onUpdateMeta({ ...meta, opponentCoach: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Tipo di sorgente video</span>
            <select
              value={meta.cameraType}
              onChange={(e) =>
                onUpdateMeta({
                  ...meta,
                  cameraType: e.target.value as MatchMeta['cameraType'],
                })
              }
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {(Object.keys(CAMERA_LABELS) as MatchMeta['cameraType'][]).map((key) => (
                <option key={key} value={key}>
                  {CAMERA_LABELS[key]}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-slate-600">Contesto partita e obiettivi dell’analisi</span>
          <textarea
            rows={2}
            value={meta.contextNote}
            onChange={(e) => onUpdateMeta({ ...meta, contextNote: e.target.value })}
            className="mt-1 w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <span>
            {meta.cameraType === 'CAMERA_LARGA_FISSA'
              ? 'Hai indicato camera tattica larga fissa: dopo il tagging puoi attivare anche il Tracking 2D opzionale.'
              : 'Con video TV o highlights il flusso consigliato è Video analisi guidata + Match analysis + KPI di evento.'}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('video')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
          >
            Inizia Video analisi
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    </div>
  );
};
