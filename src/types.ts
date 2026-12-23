export type EpistemicType = 'FATTO' | 'MISURA' | 'INFERENZA' | 'RACCOMANDAZIONE';

export type DataStatus = 'SIMULATO' | 'NON VALUTABILE' | 'VERIFICATO';

export type TeamSide = 'PROPRIA' | 'AVVERSARIA';

export type AnalysisArea =
  | 'TATTICA'
  | 'TECNICA'
  | 'FISICA'
  | 'PSICOLOGICA_OSSERVABILE';

export type NavTab = 'replay' | 'video' | 'eventi' | 'schede' | 'report';

export interface PlayerRef {
  id: string;
  team: TeamSide;
  jersey: number;
  name: string;
  role: string;
  trackId: string;
  verified: boolean;
  /** Normalized base coordinates [0..100] width x [0..100] height */
  baseX: number;
  baseY: number;
  /** Delta offset applied over normalized timeline progress t in [0..1] */
  dx: number;
  dy: number;
}

export interface EventTag {
  id: string;
  phase: string;
  label: string;
  team: TeamSide;
  startSec: number;
  endSec: number;
  epistemicType: EpistemicType;
  source: string;
  status: DataStatus;
  playerId?: string;
  zone?: string;
  note: string;
  area: AnalysisArea;
}

export interface KpiRecord {
  id: string;
  name: string;
  value: number | null;
  unit: string;
  definition: string;
  denominator: string;
  source: string;
  sampleSizeN: number;
  status: DataStatus;
  team: TeamSide;
  area: AnalysisArea;
  notes?: string;
}

export interface Finding {
  id: string;
  title: string;
  statement: string;
  epistemicType: EpistemicType;
  source: string;
  area: AnalysisArea;
  team: TeamSide;
  status: DataStatus;
  linkedEventIds: string[];
}

export interface TeamCardNote {
  id: string;
  team: TeamSide;
  area: AnalysisArea;
  title: string;
  content: string;
  epistemicType: EpistemicType;
  source: string;
  status: DataStatus;
}

export const AREA_LABELS: Record<AnalysisArea, string> = {
  TATTICA: 'Tattica',
  TECNICA: 'Tecnica',
  FISICA: 'Fisica',
  PSICOLOGICA_OSSERVABILE: 'Psicologica (comportamenti osservabili)',
};

export const EPISTEMIC_LABELS: Record<EpistemicType, string> = {
  FATTO: 'FATTO',
  MISURA: 'MISURA',
  INFERENZA: 'INFERENZA',
  RACCOMANDAZIONE: 'RACCOMANDAZIONE',
};

export const EPISTEMIC_COLORS: Record<EpistemicType, string> = {
  FATTO: 'text-slate-700',
  MISURA: 'text-teal-800',
  INFERENZA: 'text-amber-800',
  RACCOMANDAZIONE: 'text-blue-800',
};
