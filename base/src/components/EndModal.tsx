import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Crown,
  Home,
  RotateCcw,
  Shield,
  Skull,
  Star,
} from 'lucide-react';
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
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#09101f]/72 backdrop-blur-sm p-4"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="cast-panel rounded-3xl w-full max-w-md p-6 text-center animate-pop-in">
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest mb-2 border ${
            stats.victory
              ? 'bg-amber-400/20 text-amber-200 border-amber-300/50'
              : 'bg-rose-500/20 text-rose-200 border-rose-400/45'
          }`}
        >
          {stats.victory ? <Crown size={13} /> : <Skull size={13} />}
          {stats.levelName}
        </div>

        <h2
          className={`font-display font-black text-4xl tracking-wider cast-title-shadow ${
            stats.victory ? 'text-amber-200' : 'text-rose-300'
          }`}
        >
          {stats.victory ? 'VICTORY!' : 'CASTLE FALLEN'}
        </h2>

        {/* 3-Star Rating */}
        <div className="flex items-center justify-center gap-2.5 my-4">
          {[1, 2, 3].map((s) => {
            const lit = s <= stats.starsEarned;
            return (
              <Star
                key={s}
                size={s === 2 ? 44 : 34}
                className={
                  lit
                    ? 'text-yellow-300 drop-shadow-[0_0_14px_rgba(253,224,71,0.65)]'
                    : 'text-slate-700'
                }
                fill={lit ? 'currentColor' : 'none'}
              />
            );
          })}
        </div>

        {!showDetails ? (
          <div className="rounded-2xl bg-slate-950/60 border border-slate-700/70 p-4 mb-4 space-y-2 text-xs">
            <div className="flex justify-between font-bold text-slate-300">
              <span>Nights Survived</span>
              <span className="text-white font-black">
                {stats.nightsSurvived}
                {stats.totalNights > 0 ? ` / ${stats.totalNights}` : ''}
              </span>
            </div>
            <div className="flex justify-between font-bold text-slate-300">
              <span>Base Score</span>
              <span className="text-amber-100 font-extrabold">
                {stats.baseScore.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between font-bold text-slate-300">
              <span>Modifier Multiplier</span>
              <span
                className={
                  stats.modifierMult > 1
                    ? 'text-emerald-300 font-black'
                    : stats.modifierMult < 1
                      ? 'text-rose-300 font-black'
                      : 'text-slate-200 font-bold'
                }
              >
                ×{stats.modifierMult.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-700/70">
              <span className="font-display font-extrabold text-sm text-amber-200">
                FINAL SCORE
              </span>
              <span className="font-display font-black text-2xl text-yellow-300">
                {stats.finalScore.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1 text-emerald-300 font-extrabold">
              <span>Wizard XP Earned</span>
              <span>
                +{stats.xpEarned} XP
                {stats.leveledUp && ` • LEVEL ${stats.newLevel}!`}
              </span>
            </div>
            {stats.untouchable && (
              <div className="mt-1 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-300/40 text-amber-200 font-extrabold flex items-center justify-center gap-1">
                <Shield size={13} /> Untouchable Challenge Complete!
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-950/60 border border-slate-700/70 p-4 mb-4 space-y-2 text-xs">
            <div className="font-extrabold uppercase tracking-wider text-amber-200 text-[11px] mb-1">
              Run Statistics
            </div>
            {[
              ['Demons Slain', stats.enemiesSlain],
              ['Neutral Camps Cleared', stats.campsCleared],
              ['Watchtowers Built', stats.towersBuilt],
              ['Magic Runes Socketed', stats.runesSocketed],
              ['Resources Gathered', stats.resourcesGathered],
              ['Castle Integrity', `${Math.round(stats.castleHpRatio * 100)}%`],
            ].map(([label, val]) => (
              <div key={String(label)} className="flex justify-between font-bold text-slate-300">
                <span>{label}</span>
                <span className="text-amber-50 font-black">{val}</span>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => setShowDetails((v) => !v)}
          className="text-xs font-extrabold text-amber-200/90 hover:text-amber-100 mb-4 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <BarChart3 size={14} />
          {showDetails ? 'Back to Score Summary' : 'View Run Stats'}
        </button>

        <div className="space-y-2.5">
          {stats.victory && hasNextLevel && (
            <button
              onClick={onNextLevel}
              className="w-full cast-btn-gold rounded-2xl py-3 font-display font-black text-sm tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              NEXT REALM <ArrowRight size={17} />
            </button>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onReplay}
              className="cast-btn-blue rounded-xl py-2.5 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={14} /> Play Again
            </button>
            <button
              onClick={stats.leveledUp ? onOpenStats : onMenu}
              className="cast-btn-slate rounded-xl py-2.5 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {stats.leveledUp ? (
                <>
                  <Crown size={14} className="text-emerald-300" /> Spend SP
                </>
              ) : (
                <>
                  <Home size={14} /> Main Menu
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
