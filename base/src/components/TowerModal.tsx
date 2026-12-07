import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Heart,
  Recycle,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import {
  SCHOOLS,
  SCHOOL_META,
  computeTowerStats,
  type GlobalBuffs,
} from '../game/data';
import type {
  MagicSchool,
  Resources,
  RuneInventory,
  SelectedBuildingInfo,
} from '../game/types';
import { CostRow, RuneGemIcon } from './RuneIcon';

interface TowerModalProps {
  building: SelectedBuildingInfo;
  resources: Resources;
  runes: RuneInventory;
  buffs: GlobalBuffs;
  onClose: () => void;
  onSocketRune: (school: MagicSchool) => void;
  onRemoveRune: (index: number) => void;
  onUpgrade: () => void;
  onRepair: () => void;
  onRecycle: () => void;
}

const canAfford = (r: Resources, c: Resources | null) =>
  Boolean(c && r.wood >= c.wood && r.stone >= c.stone && r.gold >= c.gold);

const StatDiff: React.FC<{
  label: string;
  current: number;
  preview?: number;
  suffix?: string;
}> = ({ label, current, preview, suffix = '' }) => {
  const delta = preview !== undefined ? Number((preview - current).toFixed(2)) : 0;
  return (
    <div className="flex items-center justify-between text-xs py-0.5">
      <span className="text-slate-300/90 font-semibold">{label}</span>
      <span className="font-extrabold text-amber-50 flex items-center gap-1.5">
        <span>
          {current}
          {suffix}
        </span>
        {preview !== undefined && delta !== 0 && (
          <span
            className={
              delta > 0
                ? 'text-emerald-400 text-[11px]'
                : 'text-rose-400 text-[11px]'
            }
          >
            {delta > 0 ? `+${delta}` : delta}
            {suffix}
          </span>
        )}
      </span>
    </div>
  );
};

export const TowerModal: React.FC<TowerModalProps> = ({
  building,
  resources,
  runes,
  buffs,
  onClose,
  onSocketRune,
  onRemoveRune,
  onUpgrade,
  onRepair,
  onRecycle,
}) => {
  const [hoverSchool, setHoverSchool] = useState<MagicSchool | null>(null);

  const isTower = building.type === 'tower';
  const socketsFull = building.runes.length >= 3;
  const currentStats = building.towerStats;

  const previewStats =
    isTower && hoverSchool && !socketsFull
      ? computeTowerStats([...building.runes, hoverSchool], building.tier, buffs)
      : null;

  const upgradeOk = canAfford(resources, building.upgradeCost);
  const repairOk = canAfford(resources, building.repairCost);
  const hpPct = Math.max(0, Math.min(100, (building.hp / building.maxHp) * 100));

  return (
    <div
      className="pointer-events-auto fixed right-4 top-1/2 -translate-y-1/2 z-30 w-[308px] cast-panel rounded-2xl p-4 animate-pop-in"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display font-extrabold text-base text-amber-200 tracking-wide leading-tight">
              {previewStats ? previewStats.recipe.name : building.name}
            </h3>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-amber-400/20 text-amber-200 border border-amber-300/40">
              T{building.tier}
            </span>
          </div>
          {isTower && (
            <p className="text-[11px] text-slate-300/90 mt-0.5 leading-snug">
              {previewStats
                ? previewStats.recipe.description
                : currentStats?.recipe.description}
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
          title="Close (Esc)"
        >
          <X size={16} />
        </button>
      </div>

      {/* HP Bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between text-[11px] font-bold mb-1">
          <span className="flex items-center gap-1 text-emerald-300">
            <Heart size={12} fill="currentColor" /> Integrity
          </span>
          <span className="text-slate-100">
            {building.hp} / {building.maxHp}
            {isTower && building.kills > 0 && (
              <span className="text-amber-300 ml-2">• {building.kills} slain</span>
            )}
          </span>
        </div>
        <div className="h-2 rounded-full bg-slate-900/90 overflow-hidden border border-slate-700/70">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${hpPct}%`,
              background:
                hpPct > 55
                  ? 'linear-gradient(90deg,#22c55e,#6ee7b7)'
                  : hpPct > 28
                    ? 'linear-gradient(90deg,#f59e0b,#fde047)'
                    : 'linear-gradient(90deg,#ef4444,#fb7185)',
            }}
          />
        </div>
      </div>

      {/* Tower 3-Rune Socket Workbench */}
      {isTower && currentStats && (
        <div className="mb-3.5 rounded-xl bg-slate-900/65 border border-amber-200/20 p-2.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] uppercase tracking-wider font-extrabold text-amber-200/90 flex items-center gap-1">
              <Sparkles size={12} /> Rune Sockets ({building.runes.length}/3)
            </span>
            {socketsFull && (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/35">
                FULL
              </span>
            )}
          </div>

          {/* 3 Visual Sockets */}
          <div className="grid grid-cols-3 gap-2 mb-2.5">
            {[0, 1, 2].map((idx) => {
              const s = building.runes[idx];
              if (s) {
                const sm = SCHOOL_META[s];
                return (
                  <button
                    key={idx}
                    onClick={() => onRemoveRune(idx)}
                    title={`Click to unsocket ${sm.name} Rune`}
                    className="group relative flex flex-col items-center justify-center py-2 rounded-xl border transition hover:scale-[1.03]"
                    style={{
                      background: `radial-gradient(circle at 50% 35%, ${sm.glow}, rgba(15,23,38,0.92))`,
                      borderColor: sm.color,
                    }}
                  >
                    <RuneGemIcon school={s} size={22} />
                    <span className="text-[10px] font-extrabold mt-0.5 text-white">
                      {sm.short}
                    </span>
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-slate-900 border border-rose-400 text-rose-300 text-[9px] font-black hidden group-hover:flex items-center justify-center">
                      ×
                    </span>
                  </button>
                );
              }
              return (
                <div
                  key={idx}
                  className="flex flex-col items-center justify-center py-2 rounded-xl border border-dashed border-slate-600/80 bg-slate-950/45 text-slate-500 text-[10px] font-bold"
                >
                  <div className="w-5 h-5 rounded-full border border-slate-600/70 mb-1 flex items-center justify-center text-[11px]">
                    ◇
                  </div>
                  Empty
                </div>
              );
            })}
          </div>

          {/* Socket from inventory with GREEN/RED hover preview! */}
          <div className="grid grid-cols-4 gap-1.5 mb-2.5">
            {SCHOOLS.map((school) => {
              const sm = SCHOOL_META[school];
              const count = runes[school];
              const disabled = socketsFull || count <= 0;
              return (
                <button
                  key={school}
                  disabled={disabled}
                  onMouseEnter={() => !disabled && setHoverSchool(school)}
                  onMouseLeave={() => setHoverSchool(null)}
                  onClick={() => {
                    onSocketRune(school);
                    setHoverSchool(null);
                  }}
                  className={`flex flex-col items-center py-1.5 px-1 rounded-lg border transition ${
                    disabled
                      ? 'opacity-35 cursor-not-allowed bg-slate-950/50 border-slate-700/60'
                      : 'cursor-pointer bg-slate-800/85 border-slate-600/70 hover:border-amber-300 hover:bg-slate-700/90 hover:-translate-y-0.5'
                  }`}
                  title={
                    socketsFull
                      ? 'Tower sockets full (3/3)'
                      : count <= 0
                        ? `No ${sm.name} Runes available`
                        : `Socket ${sm.name} Rune (${sm.trait})`
                  }
                >
                  <RuneGemIcon school={school} size={18} />
                  <span
                    className="text-[10px] font-black mt-0.5"
                    style={{ color: sm.lightColor }}
                  >
                    ×{count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Stats (with green boost / red trade-off diff on hover!) */}
          <div className="border-t border-slate-700/70 pt-2 space-y-0.5">
            {previewStats && (
              <div className="text-[10px] font-extrabold text-amber-300 mb-1 flex items-center gap-1">
                <span>Preview → {previewStats.recipe.name}</span>
                <span className="px-1 rounded bg-amber-400/20 text-[9px]">
                  {previewStats.recipe.badgeText}
                </span>
              </div>
            )}
            <StatDiff
              label="Damage"
              current={currentStats.damage}
              preview={previewStats?.damage}
            />
            <StatDiff
              label="Fire Rate"
              current={currentStats.fireRate}
              preview={previewStats?.fireRate}
              suffix="/s"
            />
            <StatDiff
              label="Range"
              current={currentStats.range}
              preview={previewStats?.range}
              suffix="m"
            />
            {(currentStats.splashRadius > 0 || (previewStats?.splashRadius ?? 0) > 0) && (
              <StatDiff
                label="Splash"
                current={currentStats.splashRadius}
                preview={previewStats?.splashRadius}
                suffix="m"
              />
            )}
            {(currentStats.slowFactor > 0 || (previewStats?.slowFactor ?? 0) > 0) && (
              <StatDiff
                label="Slow"
                current={Math.round(currentStats.slowFactor * 100)}
                preview={
                  previewStats ? Math.round(previewStats.slowFactor * 100) : undefined
                }
                suffix="%"
              />
            )}
            {(currentStats.auraBonus > 0 || (previewStats?.auraBonus ?? 0) > 0) && (
              <StatDiff
                label="Tower Aura"
                current={currentStats.auraBonus}
                preview={previewStats?.auraBonus}
                suffix="%"
              />
            )}
            {(currentStats.healPerSec > 0 || (previewStats?.healPerSec ?? 0) > 0) && (
              <StatDiff
                label="Ally Heal"
                current={currentStats.healPerSec}
                preview={previewStats?.healPerSec}
                suffix="/s"
              />
            )}
            {(currentStats.spawnsGolem || previewStats?.spawnsGolem) && (
              <div className="text-[11px] font-extrabold text-pink-300 pt-0.5">
                ✦ Summons Tanky Crystal Tower Golem!
              </div>
            )}
          </div>
        </div>
      )}

      {/* Non-tower income note */}
      {!isTower && building.income && (
        <div className="mb-3 rounded-xl bg-slate-900/60 border border-slate-700/70 px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-slate-300 font-bold">Base Dawn Yield</span>
          <CostRow
            wood={building.income.wood}
            stone={building.income.stone}
            gold={building.income.gold}
            compact
          />
        </div>
      )}

      {/* Actions: Upgrade / Repair / Recycle */}
      <div className="space-y-2">
        {building.upgradeCost ? (
          <button
            disabled={!upgradeOk}
            onClick={onUpgrade}
            className={`w-full rounded-xl px-3 py-2 flex items-center justify-between font-extrabold text-xs transition ${
              upgradeOk
                ? 'cast-btn-blue cursor-pointer'
                : 'bg-slate-800/70 border border-slate-700 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <ArrowUpCircle size={15} />
              Upgrade to T{building.tier + 1}
              {building.tier === 2 &&
                (building.type === 'lumberyard' ||
                  building.type === 'quarry' ||
                  building.type === 'mill') && (
                  <span className="text-[9px] px-1 py-0.2 rounded bg-sky-300/25 text-sky-100">
                    Blue Roof
                  </span>
                )}
            </span>
            <CostRow
              wood={building.upgradeCost.wood}
              stone={building.upgradeCost.stone}
              gold={building.upgradeCost.gold}
              have={resources}
              compact
            />
          </button>
        ) : (
          <div className="text-center text-[11px] font-extrabold text-amber-300/90 py-1 rounded-lg bg-amber-400/10 border border-amber-400/25">
            ★ Max Tier Reached
          </div>
        )}

        {building.isDamaged && building.repairCost && (
          <button
            disabled={!repairOk}
            onClick={onRepair}
            className={`w-full rounded-xl px-3 py-1.5 flex items-center justify-between font-bold text-xs transition ${
              repairOk
                ? 'cast-btn-slate cursor-pointer border-emerald-400/50'
                : 'bg-slate-900/60 border border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <span className="flex items-center gap-1.5 text-emerald-300">
              <Wrench size={14} /> Repair to Full
            </span>
            <CostRow
              wood={building.repairCost.wood}
              stone={building.repairCost.stone}
              gold={building.repairCost.gold}
              have={resources}
              compact
            />
          </button>
        )}

        {building.type !== 'castle' && (
          <button
            onClick={onRecycle}
            className="w-full rounded-xl px-3 py-1.5 flex items-center justify-between text-[11px] font-bold bg-rose-950/45 hover:bg-rose-900/60 border border-rose-400/35 text-rose-200 transition cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Recycle size={13} />
              Recycle{building.runes.length > 0 ? ' (+Runes)' : ''}
            </span>
            <CostRow
              wood={building.refund.wood}
              stone={building.refund.stone}
              gold={building.refund.gold}
              compact
            />
          </button>
        )}
      </div>
    </div>
  );
};
