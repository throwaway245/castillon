import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Compass,
  Crown,
  Flame,
  Lock,
  Moon,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Swords,
  Volume2,
  VolumeX,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CLOAKS,
  DIFFICULTY_MODIFIERS,
  HATS,
  LEVELS,
  MOUNTS,
  SCHOOL_META,
  TOWER_RECIPES,
  WANDS,
} from '../game/data';
import { getTotalStars, xpRequiredForLevel } from '../game/storage';
import type {
  CloakId,
  HatId,
  MountId,
  SaveProfile,
  ScreenOverlay,
  WandId,
  WizardStats,
} from '../game/types';
import { RuneGemIcon } from './RuneIcon';

interface MenuOverlaysProps {
  overlay: ScreenOverlay;
  inGame: boolean;
  profile: SaveProfile;
  selectedLevelId: string;
  selectedModifiers: string[];
  menuNightPreview: boolean;
  onToggleMenuNight: () => void;
  onSetOverlay: (o: ScreenOverlay) => void;
  onSelectLevel: (id: string) => void;
  onToggleModifier: (id: string) => void;
  onPlayLevel: (levelId: string, modifiers: string[]) => void;
  onUpdateLoadout: (patch: Partial<SaveProfile['loadout']>) => void;
  onSpendStat: (stat: keyof WizardStats) => void;
  onResetStats: () => void;
  onToggleMute: () => void;
  onChangeVolume: (v: number) => void;
  onUnstick: () => void;
  onRestartLevel: () => void;
  onExitToMenu: () => void;
}

export const MenuOverlays: React.FC<MenuOverlaysProps> = ({
  overlay,
  inGame,
  profile,
  selectedLevelId,
  selectedModifiers,
  menuNightPreview,
  onToggleMenuNight,
  onSetOverlay,
  onSelectLevel,
  onToggleModifier,
  onPlayLevel,
  onUpdateLoadout,
  onSpendStat,
  onResetStats,
  onToggleMute,
  onChangeVolume,
  onUnstick,
  onRestartLevel,
  onExitToMenu,
}) => {
  const [loadoutTab, setLoadoutTab] = useState<'mount' | 'hat' | 'cloak' | 'wand'>('mount');
  const [statsTab, setStatsTab] = useState<'stats' | 'achievements'>('stats');
  const [confirmExit, setConfirmExit] = useState(false);

  if (overlay === 'none') return null;

  const totalStars = getTotalStars(profile);
  const xpNeed = xpRequiredForLevel(profile.level);
  const xpPct = Math.min(100, (profile.xp / xpNeed) * 100);

  const scoreMult = Number(
    selectedModifiers
      .reduce((acc, id) => {
        const m = DIFFICULTY_MODIFIERS.find((x) => x.id === id);
        return m ? acc * m.scoreMult : acc;
      }, 1)
      .toFixed(2)
  );

  // ---------------- TITLE SCREEN (clean floating over live sunlit 3D Glade diorama!) ----------------
  if (overlay === 'title') {
    return (
      <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-6 sm:p-10">
        {/* Top bar: subtle wizard rank & audio toggle */}
        <div className="flex items-center justify-between">
          <div className="pointer-events-auto cast-pill rounded-full px-3.5 py-1.5 flex items-center gap-3 text-xs font-extrabold">
            <span className="flex items-center gap-1.5 text-amber-300">
              <Crown size={14} /> Lv.{profile.level} Wizard
            </span>
            <span className="text-slate-500">|</span>
            <span className="flex items-center gap-1 text-yellow-300">
              <Star size={13} fill="currentColor" /> {totalStars} / 18
            </span>
            {profile.skillPoints > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 text-[10px]">
                +{profile.skillPoints} SP
              </span>
            )}
          </div>
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onClick={onToggleMenuNight}
              className="cast-pill h-10 px-3.5 rounded-full flex items-center gap-1.5 text-xs font-extrabold text-amber-100 hover:border-amber-300 transition cursor-pointer"
              title="Preview live Day / Night diorama lighting"
            >
              {menuNightPreview ? (
                <>
                  <Moon size={14} className="text-indigo-300" /> Night
                </>
              ) : (
                <>
                  <Sun size={14} className="text-amber-300" /> Day
                </>
              )}
            </button>
            <button
              onClick={onToggleMute}
              className="cast-pill w-10 h-10 rounded-full flex items-center justify-center text-amber-100 hover:border-amber-300 transition cursor-pointer"
              title={profile.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {profile.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </div>

        {/* Upper Emblem — frames the sunlit rotating 3D Castle diorama in full center view! */}
        <div className="flex flex-col items-center text-center mt-1 sm:mt-2">
          <div className="inline-flex items-center gap-2 mb-1.5 px-3 py-1 rounded-full bg-[#132036]/65 border border-amber-300/45 text-amber-200 text-[11px] font-extrabold tracking-[0.22em] uppercase backdrop-blur-sm">
            <RuneGemIcon school="holy" size={13} />
            <RuneGemIcon school="arcane" size={13} />
            <span>Mini RTS × Tower Defense</span>
            <RuneGemIcon school="necrotic" size={13} />
            <RuneGemIcon school="engineering" size={13} />
          </div>

          <h1
            className="font-display font-black text-5xl sm:text-7xl md:text-8xl tracking-[0.13em] cast-title-shadow animate-float-slow select-none leading-none"
            style={{
              background:
                'linear-gradient(180deg, #fff8dc 0%, #f7d26a 52%, #cf8f23 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            CASTILLON
          </h1>

          <p className="text-xs sm:text-sm font-extrabold tracking-[0.22em] uppercase text-[#fff9e8] drop-shadow-[0_2px_8px_rgba(8,14,28,0.9)] mt-1.5">
            Build by day. Survive the night.
          </p>
        </div>

        {/* Lower Actions & Subtle Controls Strip */}
        <div className="flex flex-col items-center gap-3 mt-auto">
          <div className="pointer-events-auto flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={() => onPlayLevel(selectedLevelId, selectedModifiers)}
              className="cast-btn-gold rounded-2xl px-10 py-3.5 font-display font-black text-lg tracking-wider flex items-center gap-2.5 cursor-pointer"
            >
              <Play size={20} fill="currentColor" /> PLAY
            </button>
            <button
              onClick={() => onSetOverlay('levels')}
              className="cast-btn-blue rounded-2xl px-6 py-3.5 font-extrabold text-sm tracking-wide flex items-center gap-2 cursor-pointer"
            >
              <Compass size={18} /> Levels & Modifiers
            </button>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={() => onSetOverlay('loadout')}
              className="cast-btn-slate rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Wand2 size={15} className="text-amber-300" /> Loadout
            </button>
            <button
              onClick={() => onSetOverlay('stats')}
              className="cast-btn-slate rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer relative"
            >
              <Sparkles size={15} className="text-emerald-300" /> Wizard Stats
              {profile.skillPoints > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping absolute -top-0.5 -right-0.5" />
              )}
            </button>
            <button
              onClick={() => onSetOverlay('codex')}
              className="cast-btn-slate rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen size={15} className="text-violet-300" /> Rune Codex
            </button>
          </div>

          <div className="cast-pill rounded-full px-4 py-1.5 text-[11px] font-bold text-amber-50/85 flex flex-wrap items-center justify-center gap-3">
            <span>WASD Move</span>
            <span className="text-amber-300/60">•</span>
            <span>1–8 Free Build</span>
            <span className="text-amber-300/60">•</span>
            <span>Click Tower → Socket 3 Runes</span>
            <span className="text-amber-300/60">•</span>
            <span>Q/E/F/C Spells</span>
            <span className="text-amber-300/60">•</span>
            <span>SPACE Nightfall</span>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- LEVEL SELECT & DIFFICULTY MODIFIERS ----------------
  if (overlay === 'levels') {
    const activeLvl = LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];
    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c1424]/60 backdrop-blur-sm p-4">
        <div className="cast-panel rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
          <div className="flex items-center justify-between px-6 py-4 border-b border-amber-200/20">
            <div>
              <h2 className="font-display font-black text-2xl text-amber-200 tracking-wide">
                REALMS & MODIFIERS
              </h2>
              <p className="text-xs text-slate-300 font-semibold">
                5 handcrafted campaign realms + Endless Spire • Chase 3-Star mastery
              </p>
            </div>
            <button
              onClick={() => onSetOverlay('title')}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 p-5 overflow-y-auto cast-scroll">
            {/* Levels grid */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {LEVELS.map((lvl) => {
                const stars = profile.levelStars[lvl.id] ?? 0;
                const best = profile.levelBestScore[lvl.id] ?? 0;
                const selected = lvl.id === selectedLevelId;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => onSelectLevel(lvl.id)}
                    className={`rounded-2xl p-3.5 text-left border-2 transition cursor-pointer flex flex-col justify-between ${
                      selected
                        ? 'bg-slate-800/95 border-amber-300 shadow-[0_0_20px_rgba(247,208,107,0.22)]'
                        : 'bg-slate-900/70 border-slate-700/70 hover:border-amber-200/45'
                    }`}
                  >
                    <div>
                      {/* Diorama palette swatch bar */}
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1">
                          {[
                            lvl.palette.grassB,
                            lvl.palette.treeA,
                            lvl.palette.cliffTop,
                            lvl.palette.waterColor,
                          ].map((c, i) => (
                            <span
                              key={i}
                              className="w-3.5 h-3.5 rounded-sm border border-white/25"
                              style={{ background: c }}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-950/65 text-amber-200 border border-slate-700">
                          {lvl.isEndless ? '∞ Endless' : `${lvl.totalNights} Nights`}
                        </span>
                      </div>
                      <h3 className="font-display font-extrabold text-base text-amber-50 leading-tight">
                        {lvl.index}. {lvl.name}
                      </h3>
                      <p className="text-[11px] font-bold text-amber-300/85 mb-1">
                        {lvl.subtitle}
                      </p>
                      <p className="text-[11px] text-slate-300/85 leading-snug">
                        {lvl.mechanicNote}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-700/60">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            size={14}
                            className={
                              s <= stars ? 'text-yellow-300' : 'text-slate-600'
                            }
                            fill={s <= stars ? 'currentColor' : 'none'}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-bold text-slate-300">
                        {best > 0 ? `Best ${best.toLocaleString()}` : 'Unplayed'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Difficulty Modifiers & Launch */}
            <div className="lg:col-span-5 flex flex-col justify-between bg-slate-950/55 rounded-2xl border border-slate-700/70 p-4">
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
                    <SlidersHorizontal size={14} /> Modifiers
                  </span>
                  <span
                    className={`text-xs font-black px-2 py-0.5 rounded-full border ${
                      scoreMult > 1
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                        : scoreMult < 1
                          ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                          : 'bg-slate-800 text-slate-200 border-slate-600'
                    }`}
                  >
                    Score ×{scoreMult.toFixed(2)}
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  {DIFFICULTY_MODIFIERS.map((mod) => {
                    const active = selectedModifiers.includes(mod.id);
                    return (
                      <button
                        key={mod.id}
                        onClick={() => onToggleModifier(mod.id)}
                        className={`w-full rounded-xl px-3 py-2 text-left border transition flex items-start justify-between gap-2 cursor-pointer ${
                          active
                            ? mod.positive
                              ? 'bg-amber-500/15 border-amber-300/75'
                              : 'bg-sky-500/15 border-sky-300/75'
                            : 'bg-slate-900/65 border-slate-700/70 hover:border-slate-500'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-extrabold text-amber-50 flex items-center gap-1.5">
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                                active
                                  ? 'bg-amber-300 border-amber-200 text-slate-950'
                                  : 'border-slate-500'
                              }`}
                            >
                              {active && <Check size={10} strokeWidth={3.5} />}
                            </span>
                            {mod.name}
                          </div>
                          <p className="text-[10.5px] text-slate-300/90 mt-0.5 leading-snug">
                            {mod.description}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-black whitespace-nowrap px-1.5 py-0.5 rounded ${
                            mod.positive
                              ? 'text-emerald-300 bg-emerald-500/15'
                              : 'text-rose-300 bg-rose-500/15'
                          }`}
                        >
                          {mod.positive
                            ? `+${Math.round((mod.scoreMult - 1) * 100)}%`
                            : `${Math.round((mod.scoreMult - 1) * 100)}%`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-700/70">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-300 mb-2">
                  <span>Selected: {activeLvl.name}</span>
                  <span>
                    3★ Target: {activeLvl.starThresholds[2].toLocaleString()}
                  </span>
                </div>
                <button
                  onClick={() => onPlayLevel(selectedLevelId, selectedModifiers)}
                  className="w-full cast-btn-gold rounded-2xl py-3 font-display font-black text-base tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play size={18} fill="currentColor" /> LAUNCH REALM
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- LIVE 3D TURNTABLE WIZARD LOADOUT ----------------
  if (overlay === 'loadout') {
    const items =
      loadoutTab === 'mount'
        ? MOUNTS
        : loadoutTab === 'hat'
          ? HATS
          : loadoutTab === 'cloak'
            ? CLOAKS
            : WANDS;
    const currentVal = profile.loadout[loadoutTab];

    return (
      <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-start p-4 sm:p-8">
        <div className="pointer-events-auto cast-panel rounded-3xl w-full max-w-sm max-h-[88vh] flex flex-col overflow-hidden animate-pop-in">
          <div className="flex items-center justify-between px-5 py-4 border-b border-amber-200/20">
            <div>
              <h2 className="font-display font-black text-xl text-amber-200">
                WIZARD LOADOUT
              </h2>
              <p className="text-[11px] text-slate-300 font-semibold flex items-center gap-1">
                <Star size={12} className="text-yellow-300" fill="currentColor" />
                {totalStars} Stars earned • Live 3D preview →
              </p>
            </div>
            <button
              onClick={() => onSetOverlay('title')}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5 px-4 pt-3">
            {(['mount', 'hat', 'cloak', 'wand'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setLoadoutTab(tab)}
                className={`py-1.5 rounded-xl text-[11px] font-extrabold capitalize transition cursor-pointer border ${
                  loadoutTab === tab
                    ? 'bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-900/70 text-slate-300 border-slate-700 hover:border-amber-200/45'
                }`}
              >
                {tab}s
              </button>
            ))}
          </div>

          <div className="p-4 space-y-2.5 overflow-y-auto cast-scroll">
            {items.map((item) => {
              const unlocked = totalStars >= item.unlockStars;
              const equipped = currentVal === item.id;
              return (
                <button
                  key={item.id}
                  disabled={!unlocked}
                  onClick={() => {
                    if (loadoutTab === 'mount')
                      onUpdateLoadout({ mount: item.id as MountId });
                    if (loadoutTab === 'hat')
                      onUpdateLoadout({ hat: item.id as HatId });
                    if (loadoutTab === 'cloak')
                      onUpdateLoadout({ cloak: item.id as CloakId });
                    if (loadoutTab === 'wand')
                      onUpdateLoadout({ wand: item.id as WandId });
                  }}
                  className={`w-full rounded-2xl p-3 text-left border-2 flex items-center gap-3 transition ${
                    !unlocked
                      ? 'opacity-55 bg-slate-950/60 border-slate-800 cursor-not-allowed'
                      : equipped
                        ? 'bg-slate-800/95 border-amber-300 cursor-pointer'
                        : 'bg-slate-900/70 border-slate-700/70 hover:border-amber-200/50 cursor-pointer'
                  }`}
                >
                  <div
                    className="w-11 h-11 rounded-xl shrink-0 border-2 border-white/25 flex items-center justify-center shadow-inner"
                    style={{
                      background: `linear-gradient(135deg, ${item.color} 0%, ${
                        item.secondaryColor ?? item.color
                      } 100%)`,
                    }}
                  >
                    {!unlocked ? (
                      <Lock size={16} className="text-white drop-shadow" />
                    ) : equipped ? (
                      <Check size={18} strokeWidth={3} className="text-white drop-shadow" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold text-sm text-amber-50 truncate">
                        {item.name}
                      </span>
                      {equipped && (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-300/20 text-amber-200">
                          Equipped
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300/90 leading-snug mt-0.5">
                      {unlocked ? item.bonusText : `🔒 ${item.unlockHint}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 pt-2 border-t border-amber-200/15">
            <button
              onClick={() => onSetOverlay('title')}
              className="w-full cast-btn-gold rounded-xl py-2.5 font-extrabold text-xs uppercase tracking-wider cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- WIZARD RPG STATS & ACHIEVEMENTS ----------------
  if (overlay === 'stats') {
    const statRows: {
      key: keyof WizardStats;
      name: string;
      desc: string;
      color: string;
      icon: React.ReactNode;
    }[] = [
      {
        key: 'vitality',
        name: 'Vitality',
        desc: '+34 Max HP & +1.4 HP/s regen per point',
        color: '#f43f5e',
        icon: <Shield size={18} className="text-rose-400" />,
      },
      {
        key: 'dexterity',
        name: 'Dexterity',
        desc: '+0.45 Mount speed & +9% wand attack rate',
        color: '#38bdf8',
        icon: <Zap size={18} className="text-sky-400" />,
      },
      {
        key: 'intelligence',
        name: 'Intelligence',
        desc: '+14% Wand & Hero Spell damage',
        color: '#c46bff',
        icon: <Flame size={18} className="text-violet-400" />,
      },
      {
        key: 'wisdom',
        name: 'Wisdom',
        desc: '-5% Spell cooldowns, +8% harvest & +10% XP',
        color: '#f7c948',
        icon: <Sparkles size={18} className="text-amber-300" />,
      },
    ];

    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c1424]/65 backdrop-blur-sm p-4">
        <div className="cast-panel rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden animate-pop-in">
          <div className="flex items-center justify-between px-6 py-4 border-b border-amber-200/20">
            <div>
              <h2 className="font-display font-black text-2xl text-amber-200">
                WIZARD LEVEL {profile.level}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-44 h-2 rounded-full bg-slate-900 border border-slate-700 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-yellow-200"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-slate-300">
                  {profile.xp} / {xpNeed} XP
                </span>
              </div>
            </div>
            <button
              onClick={() => onSetOverlay('title')}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex gap-2 px-6 pt-3">
            <button
              onClick={() => setStatsTab('stats')}
              className={`px-4 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                statsTab === 'stats'
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900/70 text-slate-300 border-slate-700'
              }`}
            >
              <Swords size={13} className="inline mr-1" /> Attributes
            </button>
            <button
              onClick={() => setStatsTab('achievements')}
              className={`px-4 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer ${
                statsTab === 'achievements'
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900/70 text-slate-300 border-slate-700'
              }`}
            >
              <Award size={13} className="inline mr-1" /> Achievements (
              {profile.achievements.length}/{ACHIEVEMENTS.length})
            </button>
          </div>

          <div className="p-6 overflow-y-auto cast-scroll">
            {statsTab === 'stats' ? (
              <>
                <div className="flex items-center justify-between mb-3 bg-slate-950/60 border border-emerald-400/30 rounded-xl px-4 py-2.5">
                  <span className="text-xs font-bold text-slate-200">
                    Available Skill Points
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-black text-xl text-emerald-300">
                      {profile.skillPoints}
                    </span>
                    <button
                      onClick={onResetStats}
                      className="text-[11px] font-bold text-slate-300 hover:text-amber-200 underline cursor-pointer"
                    >
                      Respec
                    </button>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {statRows.map((row) => (
                    <div
                      key={row.key}
                      className="rounded-2xl bg-slate-900/75 border border-slate-700/75 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-950/80 border border-slate-700 flex items-center justify-center">
                          {row.icon}
                        </div>
                        <div>
                          <div className="font-extrabold text-sm text-amber-50">
                            {row.name}{' '}
                            <span
                              className="ml-1 font-black"
                              style={{ color: row.color }}
                            >
                              Lv.{profile.stats[row.key]}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300/90">
                            {row.desc}
                          </p>
                        </div>
                      </div>
                      <button
                        disabled={profile.skillPoints <= 0}
                        onClick={() => onSpendStat(row.key)}
                        className={`px-3.5 py-1.5 rounded-xl font-black text-xs transition ${
                          profile.skillPoints > 0
                            ? 'cast-btn-gold cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        +1
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ACHIEVEMENTS.map((a) => {
                  const done = profile.achievements.includes(a.id);
                  return (
                    <div
                      key={a.id}
                      className={`rounded-xl p-3 border ${
                        done
                          ? 'bg-amber-400/12 border-amber-300/55'
                          : 'bg-slate-900/55 border-slate-800 opacity-65'
                      }`}
                    >
                      <div className="text-xs font-extrabold text-amber-100 flex items-center gap-1.5">
                        <span
                          className={
                            done ? 'text-amber-300' : 'text-slate-600'
                          }
                        >
                          ◆
                        </span>
                        {a.name}
                      </div>
                      <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                        {a.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- TOWER RUNE CODEX (alphabetically sorted per Castillon!) ----------------
  if (overlay === 'codex') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c1424]/70 backdrop-blur-sm p-4">
        <div className="cast-panel rounded-3xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden animate-pop-in">
          <div className="flex items-center justify-between px-6 py-4 border-b border-amber-200/20">
            <div>
              <h2 className="font-display font-black text-2xl text-amber-200">
                ELEMENTAL TOWER CODEX
              </h2>
              <p className="text-xs text-slate-300 font-semibold">
                Combine up to 3 Runes inside any Watchtower • Discovered{' '}
                {profile.discoveredRecipes.length}/{TOWER_RECIPES.length}
              </p>
            </div>
            <button
              onClick={() => onSetOverlay(inGame ? 'none' : 'title')}
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-5 overflow-y-auto cast-scroll">
            {TOWER_RECIPES.map((rec) => {
              const found = profile.discoveredRecipes.includes(rec.id);
              return (
                <div
                  key={rec.id}
                  className={`rounded-2xl p-3.5 border transition ${
                    found
                      ? 'bg-slate-800/85 border-amber-300/45'
                      : 'bg-slate-900/65 border-slate-700/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1">
                      {rec.exampleRunes.length === 0 ? (
                        <span className="text-[10px] font-bold text-slate-400">
                          No Runes
                        </span>
                      ) : (
                        rec.exampleRunes.map((s, i) => (
                          <RuneGemIcon key={i} school={s} size={16} />
                        ))
                      )}
                    </div>
                    <span
                      className="text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded border"
                      style={{
                        color: rec.accentColor,
                        borderColor: `${rec.beamColor}55`,
                        background: `${rec.roofColor}40`,
                      }}
                    >
                      {rec.badgeText}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold text-sm text-amber-50 flex items-center gap-1.5">
                    {rec.name}
                    {found && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                        title="Forged in battle"
                      />
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-300/90 mt-1 leading-snug">
                    {rec.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2 text-[10px] font-bold text-slate-200">
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/65">
                      DMG ×{rec.damageMult}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950/65">
                      SPD ×{rec.fireRateMult}
                    </span>
                    {rec.splashRadius > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-200">
                        AoE {rec.splashRadius}m
                      </span>
                    )}
                    {rec.slowFactor > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200">
                        Slow {Math.round(rec.slowFactor * 100)}%
                      </span>
                    )}
                    {rec.auraDamageBonus > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-200">
                        Aura +{Math.round(rec.auraDamageBonus * 100)}%
                      </span>
                    )}
                    {rec.spawnsGolem && (
                      <span className="px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-200">
                        Golem
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="px-6 py-2.5 border-t border-slate-700/60 bg-slate-950/45 flex flex-wrap gap-4 text-[11px] font-bold text-slate-300">
            {(['holy', 'arcane', 'necrotic', 'engineering'] as const).map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5">
                <RuneGemIcon school={s} size={14} />
                <strong style={{ color: SCHOOL_META[s].lightColor }}>
                  {SCHOOL_META[s].name}:
                </strong>{' '}
                {SCHOOL_META[s].trait}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------------- PAUSE MENU (includes Unstick Wizard per Castillon patch!) ----------------
  if (overlay === 'pause') {
    return (
      <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c1424]/65 backdrop-blur-sm p-4">
        <div className="cast-panel rounded-3xl w-full max-w-sm p-6 animate-pop-in text-center">
          <h2 className="font-display font-black text-2xl text-amber-200 tracking-wider mb-1">
            PAUSED
          </h2>
          <p className="text-xs text-slate-300 font-semibold mb-5">
            Your kingdom awaits your command
          </p>

          {/* Volume control */}
          <div className="mb-5 bg-slate-900/75 border border-slate-700/70 rounded-xl px-3.5 py-2.5 flex items-center gap-3">
            <button
              onClick={onToggleMute}
              className="text-amber-200 hover:text-white cursor-pointer"
            >
              {profile.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={profile.muted ? 0 : profile.volume}
              onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
              className="flex-1 accent-amber-400 cursor-pointer"
            />
            <span className="text-[11px] font-bold text-slate-300 w-8 text-right">
              {profile.muted ? '0%' : `${Math.round(profile.volume * 100)}%`}
            </span>
          </div>

          <div className="space-y-2.5">
            <button
              onClick={() => {
                setConfirmExit(false);
                onSetOverlay('none');
              }}
              className="w-full cast-btn-gold rounded-xl py-2.5 font-extrabold text-sm cursor-pointer"
            >
              Resume Battle
            </button>
            <button
              onClick={() => onSetOverlay('codex')}
              className="w-full cast-btn-slate rounded-xl py-2 text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5"
            >
              <BookOpen size={14} /> Tower Rune Codex
            </button>
            <button
              onClick={() => {
                onUnstick();
                onSetOverlay('none');
              }}
              className="w-full cast-btn-slate rounded-xl py-2 text-xs font-extrabold cursor-pointer"
            >
              Unstick Wizard (Return to Gate)
            </button>
            <button
              onClick={() => {
                setConfirmExit(false);
                onRestartLevel();
              }}
              className="w-full cast-btn-slate rounded-xl py-2 text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RotateCcw size={14} /> Restart Realm
            </button>

            {!confirmExit ? (
              <button
                onClick={() => setConfirmExit(true)}
                className="w-full rounded-xl py-2 text-xs font-bold bg-rose-950/55 hover:bg-rose-900/65 border border-rose-400/40 text-rose-200 cursor-pointer"
              >
                Exit to Title Menu
              </button>
            ) : (
              <div className="rounded-xl p-2.5 bg-rose-950/75 border border-rose-400/60 text-[11px] text-rose-100">
                <p className="font-bold mb-2">
                  Current realm progress will be lost. Leave battle?
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmExit(false)}
                    className="flex-1 py-1.5 rounded-lg bg-slate-800 text-slate-200 font-bold cursor-pointer"
                  >
                    Stay
                  </button>
                  <button
                    onClick={() => {
                      setConfirmExit(false);
                      onExitToMenu();
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-rose-600 text-white font-extrabold cursor-pointer"
                  >
                    Leave
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
