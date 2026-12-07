import React from 'react';
import { Cog, Coins, Mountain, Orbit, Skull, Sun, TreePine } from 'lucide-react';
import { SCHOOL_META } from '../game/data';
import type { MagicSchool, Resources } from '../game/types';

export const RuneGlyph: React.FC<{
  school: MagicSchool;
  size?: number;
  className?: string;
  colored?: boolean;
}> = ({ school, size = 18, className = '', colored = false }) => {
  const style = colored ? { color: SCHOOL_META[school].color } : undefined;
  if (school === 'holy') return <Sun size={size} strokeWidth={2.2} className={className} style={style} />;
  if (school === 'arcane') return <Orbit size={size} strokeWidth={2.15} className={className} style={style} />;
  if (school === 'necrotic') return <Skull size={size} strokeWidth={2.05} className={className} style={style} />;
  return <Cog size={size} strokeWidth={2.15} className={className} style={style} />;
};

export const WoodIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <TreePine size={size} strokeWidth={2.1} style={{ color: '#8eb585' }} />
);

export const StoneIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <Mountain size={size} strokeWidth={2.1} style={{ color: '#bfb9ac' }} />
);

export const GoldIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <Coins size={size} strokeWidth={2.1} style={{ color: '#e2c574' }} />
);

export const CostRow: React.FC<{
  cost: Partial<Resources>;
  available?: Resources;
  size?: number;
  className?: string;
}> = ({ cost, available, size = 11, className = '' }) => {
  const items: Array<{ key: keyof Resources; val: number; icon: React.ReactNode }> = [];
  if (cost.wood && cost.wood > 0) items.push({ key: 'wood', val: cost.wood, icon: <WoodIcon size={size} /> });
  if (cost.stone && cost.stone > 0) items.push({ key: 'stone', val: cost.stone, icon: <StoneIcon size={size} /> });
  if (cost.gold && cost.gold > 0) items.push({ key: 'gold', val: cost.gold, icon: <GoldIcon size={size} /> });

  if (items.length === 0) return null;

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {items.map((it) => {
        const lacking = available ? available[it.key] < it.val : false;
        return (
          <span
            key={it.key}
            className="inline-flex items-center gap-0.5 font-semibold"
            style={{
              fontFamily: 'Georgia, serif',
              color: lacking ? '#e08b82' : '#dfd2b5',
            }}
          >
            {it.val}
            {it.icon}
          </span>
        );
      })}
    </span>
  );
};
