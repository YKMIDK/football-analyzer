import React from 'react';
import { EventOutcome, EventTag, PlayerProfile } from '../types';

export const PITCH_ZONES: string[] = [
  '1/3 dif · Sinistra',
  'Centrocampo · Sinistra',
  '1/3 off · Sinistra',
  '1/3 dif · Centro',
  'Centrocampo · Centro',
  '1/3 off · Centro',
  '1/3 dif · Destra',
  'Centrocampo · Destra',
  '1/3 off · Destra',
];

const ZONE_RECTS: Array<{ zone: string; short: string; x: number; y: number; w: number; h: number }> = [
  { zone: '1/3 dif · Sinistra', short: 'Dif Sx', x: 30, y: 24, w: 330, h: 210.6 },
  { zone: 'Centrocampo · Sinistra', short: 'Cen Sx', x: 360, y: 24, w: 330, h: 210.6 },
  { zone: '1/3 off · Sinistra', short: 'Off Sx', x: 690, y: 24, w: 330, h: 210.6 },
  { zone: '1/3 dif · Centro', short: 'Dif Ctr', x: 30, y: 234.6, w: 330, h: 210.8 },
  { zone: 'Centrocampo · Centro', short: 'Cen Ctr', x: 360, y: 234.6, w: 330, h: 210.8 },
  { zone: '1/3 off · Centro', short: 'Off Ctr', x: 690, y: 234.6, w: 330, h: 210.8 },
  { zone: '1/3 dif · Destra', short: 'Dif Dx', x: 30, y: 445.4, w: 330, h: 210.6 },
  { zone: 'Centrocampo · Destra', short: 'Cen Dx', x: 360, y: 445.4, w: 330, h: 210.6 },
  { zone: '1/3 off · Destra', short: 'Off Dx', x: 690, y: 445.4, w: 330, h: 210.6 },
];

export const PitchMarkings: React.FC = () => (
  <g pointerEvents="none">
    <rect x="0" y="0" width="1050" height="680" fill="#134E32" />
    {/* Fasce di taglio campo sottili */}
    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
      <rect
        key={i}
        x={30 + i * 99}
        y={24}
        width={49.5}
        height={632}
        fill="rgba(255,255,255,0.032)"
      />
    ))}
    {/* Linee regolamentari */}
    <g fill="none" stroke="rgba(255,255,255,0.62)" strokeWidth="2.4">
      <rect x="30" y="24" width="990" height="632" />
      <line x1="525" y1="24" x2="525" y2="656" />
      <circle cx="525" cy="340" r="88" />
      <circle cx="525" cy="340" r="4" fill="rgba(255,255,255,0.8)" />
      {/* Area sinistra */}
      <rect x="30" y="138" width="156" height="404" />
      <rect x="30" y="244" width="54" height="192" />
      <circle cx="134" cy="340" r="3.5" fill="rgba(255,255,255,0.8)" />
      <path d="M 186 270 A 84 84 0 0 1 186 410" />
      <rect x="18" y="302" width="12" height="76" strokeWidth="2" />
      {/* Area destra */}
      <rect x="864" y="138" width="156" height="404" />
      <rect x="966" y="244" width="54" height="192" />
      <circle cx="916" cy="340" r="3.5" fill="rgba(255,255,255,0.8)" />
      <path d="M 864 270 A 84 84 0 0 0 864 410" />
      <rect x="1020" y="302" width="12" height="76" strokeWidth="2" />
      {/* Angoli */}
      <path d="M 30 38 A 14 14 0 0 0 44 24" />
      <path d="M 1006 24 A 14 14 0 0 0 1020 38" />
      <path d="M 30 642 A 14 14 0 0 1 44 656" />
      <path d="M 1006 656 A 14 14 0 0 1 1020 642" />
    </g>
    {/* Linee half-space discrete */}
    <g stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" strokeDasharray="8 8">
      <line x1="30" y1="234.6" x2="1020" y2="234.6" />
      <line x1="30" y1="445.4" x2="1020" y2="445.4" />
      <line x1="360" y1="24" x2="360" y2="656" />
      <line x1="690" y1="24" x2="690" y2="656" />
    </g>
  </g>
);

interface ZonePitchProps {
  selectedZone?: string;
  onSelectZone?: (zone: string) => void;
  events?: EventTag[];
  showCounts?: boolean;
  showDots?: boolean;
  className?: string;
}

const OUTCOME_DOT: Record<EventOutcome, string> = {
  POSITIVO: '#2DD4BF',
  NEGATIVO: '#F87171',
  NEUTRO: '#CBD5E1',
};

export const ZonePitchSvg: React.FC<ZonePitchProps> = ({
  selectedZone,
  onSelectZone,
  events = [],
  showCounts = false,
  showDots = true,
  className = '',
}) => {
  return (
    <div className={`relative rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 ${className}`}>
      <svg
        viewBox="0 0 1050 680"
        className="w-full h-auto block select-none"
        role="img"
        aria-label="Campo tattico a 9 zone"
      >
        <PitchMarkings />

        {ZONE_RECTS.map((r) => {
          const active = selectedZone === r.zone;
          const zoneEvents = events.filter((e) => e.zone === r.zone);
          const pos = zoneEvents.filter((e) => e.outcome === 'POSITIVO').length;
          const neg = zoneEvents.filter((e) => e.outcome === 'NEGATIVO').length;
          const count = zoneEvents.length;

          const heatOpacity =
            showCounts && count > 0 ? Math.min(0.42, 0.1 + count * 0.08) : 0;

          return (
            <g
              key={r.zone}
              onClick={onSelectZone ? () => onSelectZone(r.zone) : undefined}
              className={onSelectZone ? 'cursor-pointer' : undefined}
            >
              <rect
                x={r.x + 2}
                y={r.y + 2}
                width={r.w - 4}
                height={r.h - 4}
                rx={6}
                fill={
                  active
                    ? 'rgba(20, 184, 166, 0.34)'
                    : heatOpacity > 0
                      ? neg > pos
                        ? `rgba(239, 68, 68, ${heatOpacity})`
                        : `rgba(20, 184, 166, ${heatOpacity})`
                      : 'transparent'
                }
                stroke={active ? '#5EEAD4' : 'transparent'}
                strokeWidth={active ? 4 : 0}
              />

              <text
                x={r.x + 18}
                y={r.y + 34}
                fill={active ? '#FFFFFF' : 'rgba(255,255,255,0.72)'}
                fontSize={showCounts ? '20' : '22'}
                fontWeight={active ? '700' : '500'}
                fontFamily="IBM Plex Mono, monospace"
              >
                {r.short}
              </text>

              {showCounts && count > 0 && (
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 + 12}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="44"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {count}
                </text>
              )}

              {showCounts && count > 0 && (
                <text
                  x={r.x + r.w / 2}
                  y={r.y + r.h / 2 + 44}
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.88)"
                  fontSize="18"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  +{pos} / -{neg}
                </text>
              )}

              {showDots && !showCounts && zoneEvents.slice(0, 8).map((ev, idx) => {
                const col = idx % 4;
                const row = Math.floor(idx / 4);
                const cx = r.x + r.w - 40 - col * 32;
                const cy = r.y + r.h - 36 - row * 32;
                return (
                  <circle
                    key={ev.id}
                    cx={cx}
                    cy={cy}
                    r={10}
                    fill={OUTCOME_DOT[ev.outcome]}
                    stroke="#0F172A"
                    strokeWidth={2.5}
                  />
                );
              })}
            </g>
          );
        })}

        {/* Direzione attacco discreta */}
        <g opacity="0.65" pointerEvents="none">
          <line x1="455" y1="670" x2="595" y2="670" stroke="#FFFFFF" strokeWidth="2" />
          <polygon points="595,665 607,670 595,675" fill="#FFFFFF" />
        </g>
      </svg>
    </div>
  );
};

interface FormationSlot {
  label: string;
  x: number;
  y: number;
  roleHint: string;
}

function parseFormationLines(formation: string): number[] {
  const nums = formation
    .split(/[^0-9]+/)
    .map((n) => parseInt(n, 10))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 6);
  if (nums.length >= 3) {
    // Se inizia con "1-" (portiere), rimuovi il portiere dalle linee di movimento
    const fieldLines = nums[0] === 1 ? nums.slice(1) : nums;
    if (fieldLines.length >= 2) return fieldLines;
  }
  return [4, 3, 3];
}

function buildFormationSlots(formation: string): FormationSlot[] {
  const lines = parseFormationLines(formation);
  const slots: FormationSlot[] = [{ label: 'POR', x: 90, y: 340, roleHint: 'POR' }];
  const startX = 250;
  const endX = 870;
  const stepX = lines.length > 1 ? (endX - startX) / (lines.length - 1) : 0;

  lines.forEach((count, lineIdx) => {
    const x = startX + lineIdx * stepX;
    for (let i = 0; i < count; i += 1) {
      const y = count === 1 ? 340 : 96 + (i * (584 - 96)) / (count - 1);
      let roleHint = 'CC';
      if (lineIdx === 0) roleHint = i === 0 ? 'TS' : i === count - 1 ? 'TD' : 'DC';
      else if (lineIdx === lines.length - 1) roleHint = count === 1 ? 'ATT' : i === 0 ? 'AS' : i === count - 1 ? 'AD' : 'ATT';
      else if (lineIdx === 1 && count >= 4) roleHint = i === 0 ? 'ES' : i === count - 1 ? 'ED' : 'CC';
      slots.push({ label: roleHint, x, y, roleHint });
    }
  });
  return slots;
}

interface FormationPitchProps {
  formation: string;
  teamName: string;
  accentColor: 'blue' | 'crimson';
  profiles: PlayerProfile[];
  selectedProfileId: string | null;
  onSelectProfile: (profileId: string) => void;
}

export const FormationPitchSvg: React.FC<FormationPitchProps> = ({
  formation,
  teamName,
  accentColor,
  profiles,
  selectedProfileId,
  onSelectProfile,
}) => {
  const slots = buildFormationSlots(formation);
  const usedIds = new Set<string>();
  const matchedSlots = slots.map((slot) => {
    const match = profiles.find((p) => !usedIds.has(p.id) && p.role === slot.roleHint);
    if (match) usedIds.add(match.id);
    return { slot, profile: match ?? null };
  });

  // Se ci sono profili rimasti senza slot esatto, collegali ai primi slot liberi di movimento
  profiles.forEach((p) => {
    if (usedIds.has(p.id)) return;
    const freeIdx = matchedSlots.findIndex((ms, idx) => idx > 0 && !ms.profile);
    if (freeIdx !== -1) {
      matchedSlots[freeIdx].profile = p;
      usedIds.add(p.id);
    }
  });

  const fillMain = accentColor === 'blue' ? '#1D4ED8' : '#B91C1C';

  return (
    <div className="rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-[#0F241C]">
      <div className="px-3.5 py-2 bg-[#0B1120] border-b border-slate-800 flex items-center justify-between text-xs">
        <span className="font-semibold text-white truncate">{teamName}</span>
        <span className="font-mono text-slate-300 tabular-nums shrink-0">{formation}</span>
      </div>
      <svg viewBox="0 0 1050 680" className="w-full h-auto block select-none" role="img" aria-label={`Modulo ${formation}`}>
        <PitchMarkings />
        {matchedSlots.map(({ slot, profile }, idx) => {
          const isSelected = Boolean(profile && profile.id === selectedProfileId);
          return (
            <g
              key={`${slot.label}-${idx}`}
              transform={`translate(${slot.x}, ${slot.y})`}
              className={profile ? 'cursor-pointer' : undefined}
              onClick={profile ? () => onSelectProfile(profile.id) : undefined}
            >
              {isSelected && (
                <circle r="38" fill="none" stroke="#FACC15" strokeWidth="5" />
              )}
              <circle
                r="26"
                fill={profile ? fillMain : 'rgba(15, 23, 42, 0.65)'}
                stroke={profile ? '#FFFFFF' : 'rgba(255,255,255,0.45)'}
                strokeWidth={profile ? 3.5 : 2}
                strokeDasharray={profile ? undefined : '5 4'}
              />
              <text
                textAnchor="middle"
                dy="6"
                fill="#FFFFFF"
                fontSize={profile ? '18' : '14'}
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {profile ? `#${profile.jersey}` : slot.label}
              </text>
              {profile && (
                <g transform="translate(0, 44)">
                  <rect
                    x="-76"
                    y="-14"
                    width="152"
                    height="24"
                    rx="4"
                    fill="rgba(11, 17, 32, 0.88)"
                  />
                  <text
                    textAnchor="middle"
                    dy="3"
                    fill="#F8FAFC"
                    fontSize="13"
                    fontWeight="600"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {profile.name.replace(/\s*\(Demo\)/i, '').slice(0, 18)}
                  </text>
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
