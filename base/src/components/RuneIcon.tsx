import React from 'react';
import { SCHOOL_META } from '../game/data';
import type { MagicSchool } from '../game/types';

export const RuneGemIcon: React.FC<{
  school: MagicSchool;
  size?: number;
  className?: string;
}> = ({ school, size = 18, className = '' }) => {
  const m = SCHOOL_META[school];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      style={{ filter: `drop-shadow(0 0 4px ${m.glow})` }}
    >
      {/* Faceted low-poly octahedron diamond matching the 3D gems */}
      <polygon points="12,1.5 20.5,11.5 12,22.5 3.5,11.5" fill={m.color} />
      <polygon points="12,1.5 20.5,11.5 12,11.5" fill={m.lightColor} opacity="0.88" />
      <polygon points="12,1.5 3.5,11.5 12,11.5" fill={m.color} />
      <polygon points="12,22.5 3.5,11.5 12,11.5" fill={m.darkColor} opacity="0.72" />
      <polygon points="12,22.5 20.5,11.5 12,11.5" fill={m.darkColor} opacity="0.38" />
      <polygon
        points="12,1.5 20.5,11.5 12,22.5 3.5,11.5"
        stroke={m.lightColor}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const WoodIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <polygon points="4,15 15,4 20,9 9,20" fill="#a86d39" />
    <polygon points="4,15 15,4 17.5,6.5 6.5,17.5" fill="#c7884e" />
    <circle cx="6.5" cy="17.5" r="3.4" fill="#e5be8a" stroke="#6b411d" strokeWidth="1.4" />
  </svg>
);

export const StoneIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <polygon points="5,17 4,10 10,4 18,6 21,14 15,20" fill="#9aa8b8" />
    <polygon points="4,10 10,4 18,6 12,12" fill="#cbd7e6" />
    <polygon points="15,20 21,14 12,12 5,17" fill="#6f7d8f" />
  </svg>
);

export const GoldIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <polygon points="12,2 20,7 20,17 12,22 4,17 4,7" fill="#f2bf42" stroke="#ffeaa3" strokeWidth="1.4" />
    <polygon points="12,2 20,7 12,12 4,7" fill="#ffe07d" opacity="0.7" />
    <polygon points="12,7 16,12 12,17 8,12" fill="#c78a14" opacity="0.55" />
  </svg>
);

export const CostRow: React.FC<{
  wood?: number;
  stone?: number;
  gold?: number;
  have?: { wood: number; stone: number; gold: number };
  compact?: boolean;
}> = ({ wood = 0, stone = 0, gold = 0, have, compact }) => {
  const cls = compact ? 'text-[11px] gap-1.5' : 'text-xs gap-2.5';
  const sz = compact ? 12 : 14;
  return (
    <div className={`flex items-center flex-wrap font-bold ${cls}`}>
      {wood > 0 && (
        <span
          className={`inline-flex items-center gap-0.5 ${
            have && have.wood < wood ? 'text-rose-400' : 'text-amber-100'
          }`}
        >
          <WoodIcon size={sz} />
          {wood}
        </span>
      )}
      {stone > 0 && (
        <span
          className={`inline-flex items-center gap-0.5 ${
            have && have.stone < stone ? 'text-rose-400' : 'text-slate-200'
          }`}
        >
          <StoneIcon size={sz} />
          {stone}
        </span>
      )}
      {gold > 0 && (
        <span
          className={`inline-flex items-center gap-0.5 ${
            have && have.gold < gold ? 'text-rose-400' : 'text-yellow-300'
          }`}
        >
          <GoldIcon size={sz} />
          {gold}
        </span>
      )}
    </div>
  );
};
