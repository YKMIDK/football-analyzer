export type EpistemicType = 'FATTO' | 'MISURA' | 'INFERENZA' | 'RACCOMANDAZIONE';

export type DataStatus = 'SIMULATO' | 'NON VALUTABILE' | 'VERIFICATO';

export type TeamSide = 'PROPRIA' | 'AVVERSARIA';

export type EventOutcome = 'POSITIVO' | 'NEGATIVO' | 'NEUTRO';

export type AnalysisArea =
  | 'TATTICA'
  | 'TECNICA'
  | 'FISICA'
  | 'PSICOLOGICA_OSSERVABILE';

export type NavTab = 'home' | 'video' | 'analisi' | 'report' | 'tracking';

export type DrawTool =
  | 'pointer'
  | 'spotlight'
  | 'ring'
  | 'arrow'
  | 'dashedArrow'
  | 'curvedArrow'
  | 'line'
  | 'dashedLine'
  | 'connector'
  | 'rect'
  | 'freehand';

export interface DrawShape {
  id: string;
  tool: Exclude<DrawTool, 'pointer'>;
  color: string;
  strokeWidth: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  points?: Array<{ x: number; y: number }>;
}

export interface TimelineSnapshot {
  id: string;
  timeSec: number;
  holdSec: number;
  label: string;
  team: TeamSide;
  color: string;
  shapes: DrawShape[];
  imageDataUrl: string;
  linkedEventId?: string;
  createdAt: string;
  status: DataStatus;
}

export type TagCategory =
  | 'POSSESSO'
  | 'NON_POSSESSO'
  | 'TRANSIZIONI'
  | 'PALLE_INATTIVE'
  | 'SPECIALI';

export const TAG_CATEGORY_ORDER: TagCategory[] = [
  'POSSESSO',
  'NON_POSSESSO',
  'TRANSIZIONI',
  'PALLE_INATTIVE',
  'SPECIALI',
];

export const TAG_CATEGORY_LABELS: Record<TagCategory, string> = {
  POSSESSO: 'Fase di possesso',
  NON_POSSESSO: 'Fase di non possesso',
  TRANSIZIONI: 'Transizioni',
  PALLE_INATTIVE: 'Palle inattive',
  SPECIALI: 'Speciali',
};

export interface TagButtonDef {
  id: string;
  key: string;
  label: string;
  color: string;
  category: TagCategory;
  area: AnalysisArea;
  defaultOutcome: EventOutcome;
  preRollSec: number;
  postRollSec: number;
}

export interface MatchMeta {
  ownTeam: string;
  opponentTeam: string;
  competition: string;
  matchDate: string;
  ownFormation: string;
  opponentFormation: string;
  ownCoach: string;
  opponentCoach: string;
  cameraType: 'TV_HIGHLIGHTS' | 'TV_INTERA' | 'CAMERA_LARGA_FISSA' | 'DA_DEFINIRE';
  contextNote: string;
}

export interface PlayerRef {
  id: string;
  team: TeamSide;
  jersey: number;
  name: string;
  role: string;
  trackId: string;
  verified: boolean;
  baseX: number;
  baseY: number;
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
  outcome: EventOutcome;
  epistemicType: EpistemicType;
  source: string;
  status: DataStatus;
  playerId?: string;
  zone?: string;
  note: string;
  area: AnalysisArea;
  color?: string;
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

export interface PlayerProfile {
  id: string;
  team: TeamSide;
  jersey: number;
  name: string;
  role: string;
  preferredFoot: 'Destro' | 'Sinistro' | 'Ambidestro' | 'NON VALUTABILE';
  keyStrength: string;
  vulnerability: string;
  observableBehavior: string;
  tacticalTask: string;
  source: string;
  status: DataStatus;
}

export interface CoachProfile {
  team: TeamSide;
  name: string;
  baseSystem: string;
  inPossessionShape: string;
  outOfPossessionShape: string;
  pressingTriggers: string;
  substitutionsPattern: string;
  setPiecesNotes: string;
  gameStateManagement: string;
  source: string;
  status: DataStatus;
}

export type MatchPlanBucket =
  | 'IN_POSSESSO'
  | 'NON_POSSESSO'
  | 'TRANSIZIONI_PIA';

export interface MatchPlanItem {
  id: string;
  bucket: MatchPlanBucket;
  title: string;
  instruction: string;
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

export const OUTCOME_LABELS: Record<EventOutcome, string> = {
  POSITIVO: 'Riuscito / Positivo',
  NEGATIVO: 'Fallito / Critico',
  NEUTRO: 'Neutro / Osservazione',
};

export const PLAN_BUCKET_LABELS: Record<MatchPlanBucket, string> = {
  IN_POSSESSO: 'Fase di possesso',
  NON_POSSESSO: 'Fase di non possesso',
  TRANSIZIONI_PIA: 'Transizioni e palle inattive',
};

export const CAMERA_LABELS: Record<MatchMeta['cameraType'], string> = {
  TV_HIGHLIGHTS: 'Highlights / Clip TV con stacchi',
  TV_INTERA: 'Registrazione TV / streaming intera',
  CAMERA_LARGA_FISSA: 'Camera tattica larga fissa',
  DA_DEFINIRE: 'Da definire',
};

export const EPISTEMIC_COLORS: Record<EpistemicType, string> = {
  FATTO: 'text-slate-700 dark:text-slate-300',
  MISURA: 'text-teal-800 dark:text-teal-400',
  INFERENZA: 'text-amber-800 dark:text-amber-400',
  RACCOMANDAZIONE: 'text-blue-800 dark:text-blue-400',
};
