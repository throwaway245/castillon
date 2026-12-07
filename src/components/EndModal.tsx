import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  RotateCcw,
  Skull,
  Sparkles,
  Star,
} from 'lucide-react';
import { CHALLENGES } from '../game/data';
import type { RunStats } from '../game/types';

interface EndModalProps {
  stats: RunStats;
  hasNextLevel: boolean;
  onReplay: () => void;
  onNextLevel: () => void;
  onMenu: () => void;
  onOpenStats: () => void;
}

export const EndModal: React.FC<EndModalProps> = ({
  stats,
  hasNextLevel,
  onReplay,
  onNextLevel,
  onMenu,
  onOpenStats,
}) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div
      className="overlay-screen"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="overlay-content" style={{ width: 'min(540px, 100%)' }}>
        <div className="overlay-kicker">
          {stats.victory ? <Crown size={16} /> : <Skull size={16} />}
          {stats.levelName.toUpperCase()}
        </div>

        <h2 style={{ color: stats.victory ? '#f5e8c4' : '#e8b9b2' }}>
          {stats.victory ? 'The realm stands.' : 'The keep has fallen.'}
        </h2>

        <p className="overlay-subtitle">
          {stats.victory
            ? `Every siege broken across ${stats.nightsSurvived} ${stats.nightsSurvived === 1 ? 'night' : 'nights'}.`
            : `Your kingdom endured ${stats.nightsSurvived} ${stats.nightsSurvived === 1 ? 'night' : 'nights'} before the shadows prevailed.`}
        </p>

        {/* Gilded 3-Star Seal */}
        <div className="flex items-center justify-center gap-3 my-5">
          {[1, 2, 3].map((s) => {
            const earned = s <= stats.starsEarned;
            return (
              <div
                key={s}
                className="grid place-items-center w-12 h-12 rounded-full border transition-transform"
                style={{
                  borderColor: earned ? '#ebd08a' : '#655c4d',
                  background: earned
                    ? 'radial-gradient(circle at 50% 35%, #7d6840, #3e3425)'
                    : 'rgba(28, 26, 24, 0.5)',
                  transform: s === 2 && earned ? 'scale(1.12)' : undefined,
                }}
              >
                <Star
                  size={s === 2 ? 24 : 20}
                  fill={earned ? '#edd287' : 'none'}
                  color={earned ? '#f7e4ac' : '#6f6657'}
                  strokeWidth={1.8}
                />
              </div>
            );
          })}
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-3 gap-2.5 text-left my-4">
          <div className="folio-card p-3 text-center">
            <div className="text-[10px] tracking-[0.14em] uppercase text-[#c7b387] font-bold">
              Score
            </div>
            <div className="font-serif-title text-2xl text-[#f5e7c2] mt-0.5">
              {stats.finalScore.toLocaleString()}
            </div>
            {stats.modifierMult !== 1 && (
              <div className="text-[10px] text-[#d9bd7e]">{stats.modifierMult}× mod</div>
            )}
          </div>
          <div className="folio-card p-3 text-center">
            <div className="text-[10px] tracking-[0.14em] uppercase text-[#c7b387] font-bold">
              Foes Slain
            </div>
            <div className="font-serif-title text-2xl text-[#f5e7c2] mt-0.5">
              {stats.enemiesSlain}
            </div>
            <div className="text-[10px] text-[#b8ac95]">
              {stats.campsCleared} camp{stats.campsCleared === 1 ? '' : 's'}
            </div>
          </div>
          <div className="folio-card p-3 text-center">
            <div className="text-[10px] tracking-[0.14em] uppercase text-[#c7b387] font-bold">
              XP Earned
            </div>
            <div className="font-serif-title text-2xl text-[#a6d4bc] mt-0.5">
              +{stats.xpEarned}
            </div>
            <div className="text-[10px] text-[#c7b387]">
              {stats.leveledUp ? `Level ${stats.newLevel}!` : 'Recorded'}
            </div>
          </div>
        </div>

        {stats.untouchable && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded border border-[#d7b875]/60 bg-[#4b402f]/60 text-xs text-[#f2dda0]">
            <Sparkles size={13} /> Untouchable — The Keep took no damage
          </div>
        )}

        {/* Level Challenges */}
        {CHALLENGES.some((c) => c.levelId === stats.levelId) && (
          <div className="folio-card px-3.5 py-2 text-left my-3">
            <div className="text-[10px] tracking-[0.14em] uppercase text-[#c7b387] font-bold mb-1">
              Level Challenges
            </div>
            {CHALLENGES.filter((c) => c.levelId === stats.levelId).map((c) => {
              const done = (stats.challengesCompleted ?? []).includes(c.id);
              const isNew = (stats.challengesNew ?? []).includes(c.id);
              return (
                <div key={c.id} className="challenge-row">
                  <span className={`challenge-check ${done ? 'is-done' : ''}`}>
                    {done && <Check size={11} color="#fff4d2" strokeWidth={3} />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#f3e7c8]">
                      {c.name}
                      {isNew && <span className="challenge-new">NEW</span>}
                    </div>
                    <div className="text-[11px] text-[#bfb39d] leading-snug">{c.description}</div>
                    <div className="text-[10.5px]" style={{ color: isNew ? '#9ed4ab' : '#a89a80' }}>
                      {c.rewardText}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Expandable Battle Chronicle */}
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#cbb68a] hover:text-[#f5e1a8] my-1"
          onClick={() => setShowDetails((d) => !d)}
        >
          {showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {showDetails ? 'Hide Chronicle' : 'View Chronicle'}
        </button>

        {showDetails && (
          <div className="mt-3 p-3.5 rounded border border-[#746854] bg-[#262422]/70 text-xs text-[#d6cab2] grid grid-cols-2 gap-y-1.5 gap-x-4 text-left">
            <span>Nights Endured</span>
            <strong className="text-right text-[#f3e6c2]">
              {stats.nightsSurvived}
              {stats.totalNights > 0 ? ` / ${stats.totalNights}` : ' (Endless)'}
            </strong>
            <span>Keep Integrity</span>
            <strong className="text-right text-[#f3e6c2]">
              {Math.round(stats.castleHpRatio * 100)}%
            </strong>
            <span>Towers Raised</span>
            <strong className="text-right text-[#f3e6c2]">{stats.towersBuilt}</strong>
            <span>Runes Socketed</span>
            <strong className="text-right text-[#f3e6c2]">{stats.runesSocketed}</strong>
            <span>Resources Gathered</span>
            <strong className="text-right text-[#f3e6c2]">{stats.resourcesGathered}</strong>
            <span>Base Score</span>
            <strong className="text-right text-[#f3e6c2]">
              {stats.baseScore.toLocaleString()}
            </strong>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-4 mt-6">
          {stats.victory && hasNextLevel ? (
            <button type="button" className="primary-cta" onClick={onNextLevel}>
              <span>Next Realm</span>
              <ArrowRight size={18} />
            </button>
          ) : (
            <button type="button" className="primary-cta" onClick={onReplay}>
              <span>Ride Again</span>
              <RotateCcw size={17} />
            </button>
          )}

          {stats.victory && hasNextLevel && (
            <button type="button" className="secondary-cta" onClick={onReplay}>
              <RotateCcw size={14} /> Replay
            </button>
          )}
        </div>

        <div className="flex items-center justify-center gap-7 mt-5">
          <button type="button" className="text-cta text-sm" onClick={onOpenStats}>
            <BarChart3 size={14} /> Wizard Stats
            {stats.leveledUp && <span className="menu-header-badge ml-1">+1</span>}
          </button>
          <button type="button" className="text-cta text-sm" onClick={onMenu}>
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
