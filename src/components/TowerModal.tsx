import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Orbit,
  Sparkles,
  Swords,
  Trash2,
  Wrench,
  X,
  Zap,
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
import { CostRow, RuneGlyph } from './RuneIcon';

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
  const [confirmRecycle, setConfirmRecycle] = useState(false);

  const isTower = building.type === 'tower' && Boolean(building.towerStats);
  const currentStats = building.towerStats;
  const previewStats =
    isTower && hoverSchool && building.runes.length < 3
      ? computeTowerStats([...building.runes, hoverSchool], building.tier, buffs)
      : null;

  const hpPct = Math.max(0, Math.min(100, (building.hp / Math.max(1, building.maxHp)) * 100));
  const upgradeAffordable = canAfford(resources, building.upgradeCost);
  const repairAffordable = canAfford(resources, building.repairCost);

  const formatDelta = (curr: number, next?: number, decimals = 0) => {
    if (next === undefined) return null;
    const diff = Number((next - curr).toFixed(decimals));
    if (diff === 0) return null;
    return (
      <span
        className="ml-1 text-[10px]"
        style={{ color: diff > 0 ? '#9bd4a8' : '#e08e84' }}
      >
        {diff > 0 ? `+${diff}` : diff}
      </span>
    );
  };

  return (
    <aside
      className="rune-panel"
      aria-label="Selected structure panel"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="panel-close"
        aria-label="Close panel"
        onClick={onClose}
      >
        <X size={18} />
      </button>

      <div className="panel-eyebrow">
        {isTower ? 'DEFENSE' : building.type === 'castle' ? 'CITADEL' : 'SETTLEMENT'} / TIER{' '}
        {String(building.tier).padStart(2, '0')}
        {building.kills > 0 ? ` • ${building.kills} SLAIN` : ''}
      </div>

      <h2>{isTower && currentStats ? currentStats.recipe.name : building.name}</h2>

      <p className="panel-desc">
        {isTower && currentStats
          ? currentStats.recipe.description
          : building.type === 'castle'
            ? 'The heart of Castillon. Upgrade to strengthen its battlements and golden tax.'
            : 'Click below to reinforce, mend, or reclaim timber and stone.'}
      </p>

      {/* Structure Health Readout */}
      <div className="mt-3">
        <div className="flex items-center justify-between text-[10px] tracking-[0.09em] uppercase text-[#d8ccb2] mb-1">
          <span>Integrity</span>
          <span style={{ fontFamily: 'Georgia, serif' }}>
            {Math.ceil(building.hp)} / {building.maxHp}
          </span>
        </div>
        <div className="h-[7px] rounded overflow-hidden border border-[#8e7f63] bg-[#262320]">
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${hpPct}%`,
              background:
                hpPct > 55
                  ? 'linear-gradient(90deg, #6d9c78, #9ec99c)'
                  : hpPct > 28
                    ? 'linear-gradient(90deg, #b88b49, #e4c171)'
                    : 'linear-gradient(90deg, #9c4a4e, #d47b74)',
            }}
          />
        </div>
      </div>

      {/* Dawn Income Summary for Economy / Keep */}
      {building.income && Object.values(building.income).some((v) => (v ?? 0) > 0) && (
        <div className="mt-3 flex items-center justify-between px-2.5 py-1.5 rounded border border-[#746a57] bg-[#2a2724]/70 text-xs">
          <span className="text-[10px] uppercase tracking-[0.12em] text-[#cbb68a] font-bold">
            Dawn Yield
          </span>
          <CostRow cost={building.income} size={12} />
        </div>
      )}

      {/* 3-Socket Elemental Rune Alchemy Workbench (for Watchtowers) */}
      {isTower && currentStats && (
        <>
          <div className="socket-row">
            {[0, 1, 2].map((slot) => {
              const rune = building.runes[slot];
              const isNextPreview = !rune && slot === building.runes.length && hoverSchool;
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={!rune}
                  onClick={() => rune && onRemoveRune(slot)}
                  className={`socket ${
                    rune
                      ? `filled socket-${rune}`
                      : isNextPreview
                        ? `socket-${hoverSchool}`
                        : 'empty'
                  }`}
                  style={isNextPreview ? { opacity: 0.72, borderStyle: 'dashed' } : undefined}
                  title={
                    rune
                      ? `${SCHOOL_META[rune].name} Rune — click to remove & refund`
                      : 'Empty socket — select a rune below'
                  }
                >
                  {rune ? (
                    <RuneGlyph school={rune} size={22} />
                  ) : isNextPreview ? (
                    <RuneGlyph school={hoverSchool} size={20} />
                  ) : (
                    <span className="plus">+</span>
                  )}
                  <small>{['I', 'II', 'III'][slot]}</small>
                </button>
              );
            })}
          </div>

          {building.runes.length > 0 && (
            <div className="text-center text-[10px] text-[#b4a78d] -mt-1 mb-2">
              Click any filled socket to unsocket & refund rune
            </div>
          )}

          {/* Live Hover Recipe Transformation Preview */}
          {previewStats && previewStats.recipe.id !== currentStats.recipe.id && (
            <div className="mb-2 px-2.5 py-1.5 rounded border border-[#d7b875]/65 bg-[#4a3e2e]/65 text-xs flex items-center gap-2 text-[#f6e4b4]">
              <Sparkles size={13} className="shrink-0 text-[#ebd08a]" />
              <span className="truncate">
                Transmutes to <strong>{previewStats.recipe.name}</strong>
              </span>
            </div>
          )}

          <div className="tower-stat-line">
            <div className="tower-stat-box">
              <span className="inline-flex items-center gap-1">
                <Swords size={11} /> DMG
              </span>
              <b>
                {Math.round(currentStats.damage)}
                {formatDelta(
                  Math.round(currentStats.damage),
                  previewStats ? Math.round(previewStats.damage) : undefined
                )}
              </b>
            </div>
            <div className="tower-stat-box">
              <span className="inline-flex items-center gap-1">
                <Orbit size={11} /> RNG
              </span>
              <b>
                {currentStats.range.toFixed(1)}
                {formatDelta(currentStats.range, previewStats?.range, 1)}
              </b>
            </div>
            <div className="tower-stat-box">
              <span className="inline-flex items-center gap-1">
                <Zap size={11} /> RATE
              </span>
              <b>
                {currentStats.fireRate.toFixed(1)}/s
                {formatDelta(currentStats.fireRate, previewStats?.fireRate, 1)}
              </b>
            </div>
          </div>

          <div className="panel-divider" />

          <div className="rune-list-heading">
            RUNE INVENTORY <span>{building.runes.length} / 3 SLOTS</span>
          </div>

          <div className="rune-list">
            {SCHOOLS.map((school) => {
              const count = runes[school];
              const disabled = count === 0 || building.runes.length >= 3;
              const nextRecipe =
                building.runes.length < 3
                  ? computeTowerStats([...building.runes, school], building.tier, buffs).recipe
                  : null;
              return (
                <button
                  type="button"
                  key={school}
                  className={`rune-choice rune-${school}`}
                  disabled={disabled}
                  onMouseEnter={() => !disabled && setHoverSchool(school)}
                  onMouseLeave={() => setHoverSchool((prev) => (prev === school ? null : prev))}
                  onClick={() => {
                    onSocketRune(school);
                    setHoverSchool(null);
                  }}
                >
                  <span className="rune-choice-icon">
                    <RuneGlyph school={school} size={19} />
                  </span>
                  <span className="rune-choice-copy">
                    <strong>{SCHOOL_META[school].name}</strong>
                    <small>
                      {nextRecipe && nextRecipe.id !== currentStats.recipe.id
                        ? `→ ${nextRecipe.name}`
                        : SCHOOL_META[school].trait}
                    </small>
                  </span>
                  <em>{count}</em>
                </button>
              );
            })}
          </div>
        </>
      )}

      <div className="panel-divider" />

      {/* Upgrade, Repair & Recycle Controls */}
      <div className="grid gap-2">
        {building.upgradeCost && (
          <button
            type="button"
            className="secondary-cta w-full justify-between px-3"
            disabled={!upgradeAffordable}
            onClick={onUpgrade}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <ArrowUpCircle size={15} className="text-[#e9cc74]" />
              Upgrade to T{building.tier + 1}
            </span>
            <CostRow cost={building.upgradeCost} available={resources} size={11} />
          </button>
        )}

        {!building.upgradeCost && (
          <div className="text-center text-[10px] uppercase tracking-[0.15em] text-[#cbb68a] py-1 border border-[#6e6452]/60 rounded bg-[#272421]/50">
            Maximum Tier Reached
          </div>
        )}

        {building.isDamaged && building.repairCost && (
          <button
            type="button"
            className="secondary-cta w-full justify-between px-3"
            disabled={!repairAffordable}
            onClick={onRepair}
          >
            <span className="inline-flex items-center gap-1.5">
              <Wrench size={14} className="text-[#9ec99c]" />
              Mend Structure
            </span>
            <CostRow cost={building.repairCost} available={resources} size={11} />
          </button>
        )}

        {building.type !== 'castle' && (
          <button
            type="button"
            className="secondary-cta w-full justify-between px-3"
            style={{
              borderColor: confirmRecycle ? '#d47c72' : '#695b52',
              color: confirmRecycle ? '#f7d0ca' : '#cfc2ae',
              background: confirmRecycle
                ? 'linear-gradient(180deg, #693b39, #452827)'
                : 'rgba(44, 38, 35, 0.72)',
            }}
            onClick={() => {
              if (confirmRecycle) {
                onRecycle();
                setConfirmRecycle(false);
              } else {
                setConfirmRecycle(true);
              }
            }}
            onMouseLeave={() => setConfirmRecycle(false)}
          >
            <span className="inline-flex items-center gap-1.5 text-xs">
              <Trash2 size={13} />
              {confirmRecycle ? 'Click again to dismantle' : 'Dismantle'}
            </span>
            <CostRow cost={building.refund} size={10} />
          </button>
        )}
      </div>
    </aside>
  );
};
