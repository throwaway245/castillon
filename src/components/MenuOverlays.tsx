import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  Castle,
  Check,
  Compass,
  Crown,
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
  WandSparkles,
  X,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  CHALLENGES,
  CLOAKS,
  ENEMY_SPECS,
  isLoadoutUnlocked,
  DIFFICULTY_MODIFIERS,
  HATS,
  LEVELS,
  MOUNTS,
  SCHOOLS,
  SCHOOL_META,
  TOWER_RECIPES,
  WANDS,
} from '../game/data';
import { getTotalStars, xpRequiredForLevel } from '../game/storage';
import type {
  CloakId,
  HatId,
  EnemyKind,
  MagicSchool,
  MountId,
  SaveProfile,
  ScreenOverlay,
  WandId,
  WizardStats,
} from '../game/types';
import { RuneGlyph } from './RuneIcon';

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

const STAT_META: Array<{
  key: keyof WizardStats;
  label: string;
  effect: string;
}> = [
  { key: 'vitality', label: 'Vitality', effect: '+34 Max Wizard HP & faster passive regen' },
  { key: 'dexterity', label: 'Dexterity', effect: '+Mount gallop speed & quicker wand cadence' },
  { key: 'intelligence', label: 'Intelligence', effect: '+14% wand bolts & active spell power' },
  { key: 'wisdom', label: 'Wisdom', effect: 'Faster spell cooldowns, harvest yield & XP' },
];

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
  const [codexFilter, setCodexFilter] = useState<MagicSchool | 'all'>('all');

  if (overlay === 'none') return null;

  const totalStars = getTotalStars(profile);
  const selectedLevel = LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];
  const scoreMult = Number(
    selectedModifiers
      .reduce((acc, id) => {
        const m = DIFFICULTY_MODIFIERS.find((x) => x.id === id);
        return m ? acc * m.scoreMult : acc;
      }, 1)
      .toFixed(2)
  );

  // =====================================================================
  // 1. TITLE SCREEN (/art-style signature editorial opening screen!)
  // =====================================================================
  if (overlay === 'title') {
    return (
      <div className="menu-screen">
        <div className="menu-shade" />

        <header className="menu-header">
          <div className="menu-header-mark">
            <span className="crest-small">
              <Castle size={16} strokeWidth={1.55} />
            </span>
            <span className="menu-header-caption">AN ORIGINAL BROWSER ADVENTURE</span>
          </div>

          <nav className="menu-nav" aria-label="Main menu navigation">
            <button
              type="button"
              className="menu-header-link"
              onClick={() => onSetOverlay('levels')}
            >
              REALMS
            </button>
            <button
              type="button"
              className="menu-header-link"
              onClick={() => onSetOverlay('loadout')}
            >
              LOADOUT
            </button>
            <button
              type="button"
              className="menu-header-link"
              onClick={() => onSetOverlay('stats')}
            >
              STATS
              {profile.skillPoints > 0 && (
                <span className="menu-header-badge">{profile.skillPoints}</span>
              )}
            </button>
            <button
              type="button"
              className="menu-header-link"
              onClick={() => onSetOverlay('codex')}
            >
              CODEX
            </button>
            <button
              type="button"
              className="menu-header-link"
              onClick={() => onSetOverlay('help')}
            >
              HOW TO PLAY <ArrowUpRight size={14} />
            </button>
            <button
              type="button"
              className="menu-day-toggle"
              onClick={onToggleMenuNight}
              title={menuNightPreview ? 'Preview sunlit day' : 'Preview moonlit night'}
              aria-label={menuNightPreview ? 'Switch preview to day' : 'Switch preview to night'}
            >
              {menuNightPreview ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </nav>
        </header>

        <div className="menu-content">
          <div className="menu-kicker">
            <span className="kicker-line" /> A LITTLE REALM. A LONG NIGHT.
          </div>

          <h1 className="game-title">
            Castillon
            <span className="title-spark">
              <Sparkles size={19} strokeWidth={1.25} />
            </span>
          </h1>

          <div className="title-rule">
            <span />
          </div>

          <p className="menu-description">
            Build a kingdom by day.
            <br />
            Defend it with magic by night.
          </p>

          <div className="menu-realm-note">
            <Compass size={13} color="#d7b875" />
            <span>
              {selectedLevel.name} •{' '}
              {selectedLevel.isEndless ? 'Endless Siege' : `${selectedLevel.totalNights} Nights`}
              {selectedModifiers.length > 0 ? ` • ${scoreMult}× Score` : ''}
            </span>
          </div>

          <div className="menu-actions">
            <button
              type="button"
              className="primary-cta"
              onClick={() => onPlayLevel(selectedLevel.id, selectedModifiers)}
            >
              <span>Begin your reign</span>
              <ArrowRight size={20} strokeWidth={1.7} />
            </button>

            <button
              type="button"
              className="text-cta"
              onClick={() => onSetOverlay('levels')}
            >
              Choose realm <ArrowUpRight size={16} />
            </button>

            <button
              type="button"
              className="text-cta"
              onClick={() => onSetOverlay('help')}
            >
              How to play <ArrowUpRight size={16} />
            </button>
          </div>
        </div>

        <footer className="menu-footer">
          <span>BUILD</span>
          <i />
          <span>DEFEND</span>
          <i />
          <span>SURVIVE</span>
          <i />
          <span className="inline-flex items-center gap-1.5 text-[#e6cf99]">
            <Star size={11} fill="#e6cf99" /> LV {profile.level} • {totalStars} STARS
          </span>
        </footer>
      </div>
    );
  }

  // =====================================================================
  // 2. REALMS & DIFFICULTY MODIFIERS ATLAS
  // =====================================================================
  if (overlay === 'levels') {
    return (
      <div className="overlay-screen" onPointerDown={(e) => e.stopPropagation()}>
        <div className="overlay-content wide-overlay text-left">
          <button
            type="button"
            className="help-close"
            aria-label="Close realms"
            onClick={() => onSetOverlay('title')}
          >
            <X size={20} />
          </button>

          <div className="text-center">
            <div className="overlay-kicker">
              <Compass size={15} /> ATLAS OF THE REALM
            </div>
            <h2>Choose Your Island</h2>
            <p className="overlay-subtitle">
              Select an island kingdom to preview its waters and customize optional siege vows.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6">
            {LEVELS.map((lvl) => {
              const active = lvl.id === selectedLevel.id;
              const stars = profile.levelStars[lvl.id] ?? 0;
              const best = profile.levelBestScore[lvl.id] ?? 0;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => onSelectLevel(lvl.id)}
                  className={`folio-card p-4 text-left flex flex-col justify-between ${active ? 'is-selected' : ''}`}
                >
                  <div>
                    {/* Watercolor palette strip */}
                    <div className="flex h-1.5 w-full rounded overflow-hidden mb-3 border border-[#2c2723]">
                      <span className="flex-1" style={{ background: lvl.palette.waterColor }} />
                      <span className="flex-1" style={{ background: lvl.palette.cliffMid }} />
                      <span className="flex-1" style={{ background: lvl.palette.grassA }} />
                      <span className="flex-1" style={{ background: lvl.palette.treeA }} />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold tracking-[0.15em] uppercase text-[#ccb586]">
                        {lvl.isEndless ? 'ENDLESS' : `REALM 0${lvl.index} • ${lvl.totalNights} NIGHTS`}
                      </span>
                      <span className="inline-flex gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            size={12}
                            fill={s <= stars ? '#ebd08a' : 'none'}
                            color={s <= stars ? '#f5e0a2' : '#6c6352'}
                          />
                        ))}
                      </span>
                    </div>

                    <div className="font-serif-title text-2xl text-[#f5ebd0] mt-1 leading-tight">
                      {lvl.name}
                    </div>
                    <div className="text-xs italic text-[#cbbda4]">{lvl.subtitle}</div>
                    <p className="text-xs text-[#cfc3ad] mt-2 leading-snug">{lvl.mechanicNote}</p>
                    <div
                      className="mt-2 px-2 py-1.5 rounded border-l-2 bg-[#2a2622]/70"
                      style={{ borderColor: lvl.twist.color }}
                    >
                      <div
                        className="text-[10px] font-bold tracking-[0.14em] uppercase"
                        style={{ color: lvl.twist.color }}
                      >
                        Twist: {lvl.twist.name}
                      </div>
                      <div className="text-[11px] text-[#cbbda4] leading-snug mt-0.5">
                        {lvl.twist.description}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#8e7f63]/25 flex items-center justify-between text-[11px] text-[#bdb19a]">
                    <span>
                      {lvl.laneAngles.length} Portals •{' '}
                      <span className="text-[#ebd08a]">
                        {CHALLENGES.filter((c) => c.levelId === lvl.id && profile.challenges.includes(c.id)).length}/
                        {CHALLENGES.filter((c) => c.levelId === lvl.id).length} Challenges
                      </span>
                    </span>
                    <span>
                      {lvl.isEndless && profile.endlessBestNight > 0
                        ? `Best: Night ${profile.endlessBestNight}`
                        : best > 0
                          ? `Best: ${best.toLocaleString()}`
                          : 'Uncharted'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="panel-divider my-5" />

          <div className="overlay-kicker mb-2" style={{ justifyContent: 'flex-start' }}>
            <Award size={14} /> {selectedLevel.name.toUpperCase()} — LEVEL CHALLENGES
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {CHALLENGES.filter((c) => c.levelId === selectedLevel.id).map((c) => {
              const done = profile.challenges.includes(c.id);
              return (
                <div key={c.id} className={`folio-card px-3 py-2.5 ${done ? 'is-selected' : ''}`}>
                  <div className="flex items-center gap-2">
                    <span className={`challenge-check ${done ? 'is-done' : ''}`}>
                      {done && <Check size={11} color="#fff4d2" strokeWidth={3} />}
                    </span>
                    <span className="text-xs font-semibold text-[#f3e7c8]">{c.name}</span>
                  </div>
                  <div className="text-[11px] text-[#bfb39d] leading-snug mt-1">{c.description}</div>
                  <div className="text-[10.5px] mt-1" style={{ color: done ? '#9ed4ab' : '#e0b878' }}>
                    {done ? '✓ ' : ''}
                    {c.rewardText}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="panel-divider my-5" />

          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <span className="overlay-kicker" style={{ justifyContent: 'flex-start' }}>
              <SlidersHorizontal size={14} /> SIEGE VOWS &amp; MODIFIERS
            </span>
            <span className="text-xs font-semibold text-[#ebd08a]">
              Score Multiplier: {scoreMult}×
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {DIFFICULTY_MODIFIERS.map((mod) => {
              const on = selectedModifiers.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onToggleModifier(mod.id)}
                  className={`folio-card px-3 py-2.5 text-left flex items-start justify-between gap-2 ${on ? 'is-selected' : ''}`}
                >
                  <div>
                    <div className="text-xs font-semibold text-[#f3e7c8] flex items-center gap-1.5">
                      {on && <Check size={12} color="#ebd08a" />}
                      {mod.name}
                    </div>
                    <div className="text-[11px] text-[#bfb39d] leading-snug mt-0.5">
                      {mod.description}
                    </div>
                  </div>
                  <span
                    className="text-[11px] font-bold shrink-0"
                    style={{
                      fontFamily: 'Georgia, serif',
                      color: mod.positive ? '#e5aa8a' : '#9ed4ab',
                    }}
                  >
                    {mod.scoreMult}×
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
            <button
              type="button"
              className="text-cta text-sm"
              onClick={() => onSetOverlay('title')}
            >
              Back to title
            </button>
            <button
              type="button"
              className="primary-cta"
              onClick={() => onPlayLevel(selectedLevel.id, selectedModifiers)}
            >
              <span>Embark on {selectedLevel.name}</span>
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================================
  // 3. LIVE 3D LOADOUT TURNTABLE DRAWER (Wizard & Horse visible on right!)
  // =====================================================================
  if (overlay === 'loadout') {
    const tabs: Array<{ id: typeof loadoutTab; label: string }> = [
      { id: 'mount', label: 'Steed' },
      { id: 'hat', label: 'Hat' },
      { id: 'cloak', label: 'Cloak' },
      { id: 'wand', label: 'Staff' },
    ];

    const list =
      loadoutTab === 'mount'
        ? MOUNTS
        : loadoutTab === 'hat'
          ? HATS
          : loadoutTab === 'cloak'
            ? CLOAKS
            : WANDS;

    return (
      <div className="loadout-screen">
        <aside className="loadout-drawer" onPointerDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="panel-close"
            aria-label="Close loadout"
            onClick={() => onSetOverlay('title')}
          >
            <X size={19} />
          </button>

          <div className="overlay-kicker" style={{ justifyContent: 'flex-start' }}>
            <WandSparkles size={14} /> ROYAL ARMORY
          </div>
          <h2 className="font-serif-title text-4xl font-normal text-[#f4e9cc] mt-1 mb-1">
            Wizard Loadout
          </h2>
          <p className="text-xs text-[#cfc3ad] mb-4">
            Complete Level Challenges to unlock noble steeds, robes, and enchanted staves.
            <span className="ml-2 text-[#ebd08a] font-semibold">
              {profile.challenges.length}/{CHALLENGES.length} challenges
            </span>
          </p>

          <div className="grid grid-cols-4 gap-1.5 mb-4">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setLoadoutTab(t.id)}
                className={`py-2 rounded text-xs font-bold tracking-[0.12em] uppercase border transition ${
                  loadoutTab === t.id
                    ? 'border-[#f1d994] bg-[#665640] text-[#faf0d2]'
                    : 'border-[#6f6452] bg-[#36312d] text-[#cbbda4] hover:border-[#bba67b]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="grid gap-2.5">
            {list.map((item) => {
              const unlocked = isLoadoutUnlocked(item, profile.challenges);
              const equipped = profile.loadout[loadoutTab] === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (!unlocked) return;
                    if (loadoutTab === 'mount') onUpdateLoadout({ mount: item.id as MountId });
                    else if (loadoutTab === 'hat') onUpdateLoadout({ hat: item.id as HatId });
                    else if (loadoutTab === 'cloak') onUpdateLoadout({ cloak: item.id as CloakId });
                    else onUpdateLoadout({ wand: item.id as WandId });
                  }}
                  className={`folio-card p-3.5 text-left flex items-center gap-3.5 ${
                    equipped ? 'is-selected' : ''
                  } ${!unlocked ? 'opacity-55' : ''}`}
                >
                  <div
                    className="w-11 h-11 rounded-full shrink-0 border-2 border-[#b6a37a] grid place-items-center"
                    style={{
                      background: item.secondaryColor
                        ? `linear-gradient(135deg, ${item.color} 55%, ${item.secondaryColor} 100%)`
                        : item.color,
                    }}
                  >
                    {!unlocked ? (
                      <Lock size={15} color="#f5ebd1" />
                    ) : equipped ? (
                      <Check size={17} color="#fff7df" strokeWidth={2.8} />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="font-serif-title text-xl font-normal text-[#f5ebd1] leading-none">
                        {item.name}
                      </strong>
                      {equipped && (
                        <span className="text-[9px] font-bold tracking-[0.14em] uppercase text-[#ebd08a]">
                          EQUIPPED
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#cfc3ad] mt-1">{item.bonusText}</div>
                    {!unlocked && (
                      <div className="text-[10.5px] text-[#e0b878] mt-0.5">
                        <Lock size={10} className="inline mr-1" />
                        {item.unlockHint}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="panel-divider my-5" />

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              className="text-cta text-sm"
              onClick={() => onSetOverlay('title')}
            >
              Return to title
            </button>
            <button
              type="button"
              className="primary-cta"
              style={{ minHeight: 44, padding: '8px 18px', fontSize: 13 }}
              onClick={() => onPlayLevel(selectedLevel.id, selectedModifiers)}
            >
              <span>Ride Out</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </aside>
      </div>
    );
  }

  // =====================================================================
  // 4. WIZARD STATS & ACHIEVEMENTS CHRONICLE
  // =====================================================================
  if (overlay === 'stats') {
    const needXp = xpRequiredForLevel(profile.level);
    const xpPct = Math.max(0, Math.min(100, (profile.xp / Math.max(1, needXp)) * 100));
    const spentPoints =
      profile.stats.vitality -
      1 +
      (profile.stats.dexterity - 1) +
      (profile.stats.intelligence - 1) +
      (profile.stats.wisdom - 1);

    return (
      <div className="overlay-screen" onPointerDown={(e) => e.stopPropagation()}>
        <div className="overlay-content wide-overlay text-left">
          <button
            type="button"
            className="help-close"
            aria-label="Close stats"
            onClick={() => onSetOverlay('title')}
          >
            <X size={20} />
          </button>

          <div className="text-center">
            <div className="overlay-kicker">
              <Crown size={15} /> CHRONICLE OF THE ARCHMAGE
            </div>
            <h2>Level {profile.level} Wizard</h2>
            <p className="overlay-subtitle">
              {profile.xp} / {needXp} XP to next level • {totalStars} ★ earned •{' '}
              {profile.totalKills.toLocaleString()} invaders vanquished
            </p>
            <div className="max-w-md mx-auto mt-3 h-2 rounded-full overflow-hidden border border-[#9e8c67] bg-[#24211e]">
              <div
                className="h-full"
                style={{
                  width: `${xpPct}%`,
                  background: 'linear-gradient(90deg, #b89259, #f0d58f)',
                }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 mt-6 mb-3">
            <span className="overlay-kicker" style={{ justifyContent: 'flex-start' }}>
              <Sparkles size={14} /> ATTRIBUTES ({profile.skillPoints} UNSPENT POINTS)
            </span>
            {spentPoints > 0 && (
              <button
                type="button"
                className="secondary-cta text-xs py-1 px-3"
                style={{ minHeight: 30 }}
                onClick={onResetStats}
              >
                <RotateCcw size={12} /> Reset Points
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STAT_META.map((st) => (
              <div
                key={st.key}
                className="folio-card p-3.5 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-serif-title text-2xl text-[#f5ebd0] leading-none">
                    {st.label}{' '}
                    <span className="text-[#e9cc74] text-lg">
                      Lv.{profile.stats[st.key]}
                    </span>
                  </div>
                  <div className="text-xs text-[#cfc3ad] mt-1">{st.effect}</div>
                </div>
                <button
                  type="button"
                  className="secondary-cta px-3"
                  disabled={profile.skillPoints <= 0}
                  onClick={() => onSpendStat(st.key)}
                >
                  +1
                </button>
              </div>
            ))}
          </div>

          <div className="panel-divider my-5" />

          <div className="overlay-kicker mb-3" style={{ justifyContent: 'flex-start' }}>
            <Award size={14} /> ROYAL SEALS ({profile.achievements.length} / {ACHIEVEMENTS.length})
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = profile.achievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`folio-card p-3 flex items-start gap-2.5 ${
                    unlocked ? 'is-selected' : 'opacity-50'
                  }`}
                >
                  <div className="w-7 h-7 rounded-full border border-[#aa946c] grid place-items-center shrink-0 mt-0.5 text-[#ebd08a]">
                    {unlocked ? <Check size={14} /> : <Lock size={12} />}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[#f3e6c2]">{ach.name}</div>
                    <div className="text-[11px] text-[#c7bca7] leading-snug mt-0.5">
                      {ach.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              className="text-cta text-sm"
              onClick={() => onSetOverlay('title')}
            >
              Return to title
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================================
  // 5. RUNE ALCHEMY CODEX (All Tower Recipes)
  // =====================================================================
  if (overlay === 'codex') {
    const filtered =
      codexFilter === 'all'
        ? TOWER_RECIPES
        : TOWER_RECIPES.filter((r) => r.exampleRunes.includes(codexFilter));

    return (
      <div className="overlay-screen" onPointerDown={(e) => e.stopPropagation()}>
        <div className="overlay-content wide-overlay text-left">
          <button
            type="button"
            className="help-close"
            aria-label="Close codex"
            onClick={() => onSetOverlay(inGame ? 'none' : 'title')}
          >
            <X size={20} />
          </button>

          <div className="text-center">
            <div className="overlay-kicker">
              <BookOpen size={15} /> GRIMOIRE OF RUNE ALCHEMY
            </div>
            <h2>Tower Recipes</h2>
            <p className="overlay-subtitle">
              Socket up to 3 elemental runes into any Watchtower. Order does not matter — experiment freely!
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 mt-5 mb-4">
            <button
              type="button"
              onClick={() => setCodexFilter('all')}
              className={`px-3 py-1.5 rounded text-xs font-bold uppercase tracking-[0.12em] border ${
                codexFilter === 'all'
                  ? 'border-[#f1d994] bg-[#665640] text-[#faf0d2]'
                  : 'border-[#6f6452] bg-[#36312d] text-[#cbbda4]'
              }`}
            >
              All ({TOWER_RECIPES.length})
            </button>
            {SCHOOLS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setCodexFilter(s)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold uppercase tracking-[0.1em] border ${
                  codexFilter === s
                    ? 'border-[#f1d994] bg-[#665640] text-[#faf0d2]'
                    : 'border-[#6f6452] bg-[#36312d] text-[#cbbda4]'
                }`}
              >
                <RuneGlyph school={s} size={13} colored />
                {SCHOOL_META[s].name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filtered.map((rec) => {
              const found = profile.discoveredRecipes.includes(rec.id) || rec.exampleRunes.length === 0;
              return (
                <div
                  key={rec.id}
                  className={`folio-card p-3.5 flex flex-col justify-between ${
                    found ? '' : 'opacity-80'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1">
                        {rec.exampleRunes.length === 0 ? (
                          <span className="text-[10px] uppercase tracking-[0.12em] text-[#b4a78c]">
                            Empty Sockets
                          </span>
                        ) : (
                          rec.exampleRunes.map((s, i) => (
                            <span
                              key={`${rec.id}-${i}`}
                              className="w-6 h-6 rounded-full border border-[#8c7b60] bg-[#242220] grid place-items-center"
                              style={{ color: SCHOOL_META[s].color }}
                              title={SCHOOL_META[s].name}
                            >
                              <RuneGlyph school={s} size={13} />
                            </span>
                          ))
                        )}
                      </div>
                      {found && (
                        <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#e9cc74]">
                          CRAFTED
                        </span>
                      )}
                    </div>

                    <div className="font-serif-title text-xl text-[#f5ebd1] leading-tight">
                      {rec.name}
                    </div>
                    <p className="text-xs text-[#cfc3ad] mt-1 leading-snug">{rec.description}</p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#8e7f63]/25 flex items-center justify-between text-[10.5px] text-[#d4c6a8]">
                    <span>DMG ×{rec.damageMult.toFixed(1)}</span>
                    <span>SPD ×{rec.fireRateMult.toFixed(1)}</span>
                    <span>RNG ×{rec.rangeMult.toFixed(1)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="panel-divider my-6" />
          <div className="text-center">
            <div className="overlay-kicker">
              <Swords size={15} /> BESTIARY OF THE DEMON HORDE
            </div>
            <p className="overlay-subtitle">
              Know thy foe. Arcane pierces armor, Holy smites the restless dead, and splash
              punishes swarms.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-4">
            {(Object.keys(ENEMY_SPECS) as EnemyKind[]).map((k) => {
              const sp = ENEMY_SPECS[k];
              return (
                <div key={k} className="folio-card p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-4 h-4 rounded-full border border-[#2c2723]"
                        style={{ background: `linear-gradient(135deg, ${sp.bodyColor} 60%, ${sp.accentColor})` }}
                      />
                      <span className="font-serif-title text-lg text-[#f5ebd1] leading-tight">{sp.name}</span>
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#e9cc74]">
                      {sp.isBoss ? 'BOSS' : sp.siege ? 'SIEGE' : sp.flying ? 'FLYING' : sp.phasing ? 'PHASING' : sp.armor ? 'ARMORED' : sp.healer ? 'SUPPORT' : sp.splitsInto ? 'SPLITTER' : 'GROUND'}
                    </span>
                  </div>
                  <p className="text-xs text-[#cfc3ad] mt-1.5 leading-snug">{sp.trait}</p>
                  <div className="mt-2 pt-2 border-t border-[#8e7f63]/25 flex items-center justify-between text-[10.5px] text-[#d4c6a8]">
                    <span>HP {sp.hp}</span>
                    <span>DMG {sp.damage}</span>
                    <span>SPD {sp.speed.toFixed(1)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              className="secondary-cta"
              onClick={() => onSetOverlay(inGame ? 'none' : 'title')}
            >
              {inGame ? 'Back to Realm' : 'Return to Title'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================================
  // 6. HOW TO PLAY FOLIO (/art-style signature 4-step numbered guide!)
  // =====================================================================
  if (overlay === 'help') {
    return (
      <div className="overlay-screen" onPointerDown={(e) => e.stopPropagation()}>
        <div className="overlay-content text-left" style={{ width: 'min(660px, 100%)' }}>
          <button
            type="button"
            className="help-close"
            aria-label="Close guide"
            onClick={() => onSetOverlay(inGame ? 'none' : 'title')}
          >
            <X size={20} />
          </button>

          <div className="overlay-kicker" style={{ justifyContent: 'flex-start' }}>
            <BookOpen size={15} /> ROYAL FIELD GUIDE
          </div>
          <h2>How to play</h2>

          <div className="guide-steps">
            <div>
              <span className="guide-number">I</span>
              <div>
                <h3>Ride &amp; gather by day</h3>
                <p>
                  Gallop across the island with WASD or arrow keys. Ride near olive trees, limestone
                  rocks, and glowing teal crystal clusters to harvest wood, stone, and gold automatically
                  while your villagers lend a hand.
                </p>
              </div>
            </div>
            <div>
              <span className="guide-number">II</span>
              <div>
                <h3>Raise your miniature kingdom</h3>
                <p>
                  Pick Watchtowers, Stone Walls, Cottages, Farm Mills, Lumberyards, Quarries, Barracks,
                  or Healing Shrines from the bottom Build dock (or keys 1–8) and place them on open meadow.
                </p>
              </div>
            </div>
            <div>
              <span className="guide-number">III</span>
              <div>
                <h3>Socket elemental runes</h3>
                <p>
                  Click any Watchtower to open its 3-socket workbench. Combine Holy, Arcane, Necrotic,
                  and Engineering runes into Catapults, Solar Sanctums, Tesla Coils, Tower Golems, and more!
                  Clear neutral Raider Camps &amp; visit glowing Rune Shrines for extra runes.
                </p>
              </div>
            </div>
            <div>
              <span className="guide-number">IV</span>
              <div>
                <h3>Defend the keep by night</h3>
                <p>
                  Press Space when ready to call the night early for bonus gold. Your staff auto-fires
                  (or hold click to aim bolts), Dash with Shift, unleash spells with Q / E / F / C, and
                  rally Barracks knights with R.
                </p>
              </div>
            </div>
            <div>
              <span className="guide-number">V</span>
              <div>
                <h3>Know your foe</h3>
                <p>
                  Arcane magic pierces the armor of Iron Wardens, Holy magic deals double damage to
                  Grave Wraiths (and stops the dead from rising), splash damage punishes Bile Hulks
                  that burst into Imps, and Blood Shamans should be focused before they heal the horde.
                </p>
              </div>
            </div>
            <div>
              <span className="guide-number">VI</span>
              <div>
                <h3>Master every realm</h3>
                <p>
                  Each realm has its own twist — Royal Decrees, Templar Tithes, Mana Wells, Meteor Rain,
                  Restless Dead, and Endless Mutations. Complete its 3 Level Challenges to unlock new
                  steeds, hats, cloaks, and staves in the Royal Armory.
                </p>
              </div>
            </div>
          </div>

          <div className="guide-controls">
            <span><kbd>WASD</kbd> Ride</span>
            <span><kbd>SHIFT</kbd> Dash</span>
            <span><kbd>CLICK</kbd> Aim / Select</span>
            <span><kbd>1–8</kbd> Build</span>
            <span><kbd>Q E F C</kbd> Spells</span>
            <span><kbd>R</kbd> Rally Knights</span>
            <span><kbd>SPACE</kbd> Call Night</span>
            <span><kbd>G</kbd> Dawn Blessing</span>
            <span><kbd>[ ]</kbd> Rotate View</span>
            <span><kbd>ESC</kbd> Cancel / Pause</span>
          </div>

          <button
            type="button"
            className="primary-cta"
            style={{ minHeight: 48, fontSize: 14 }}
            onClick={() => onSetOverlay(inGame ? 'none' : 'title')}
          >
            <span>{inGame ? 'Return to battle' : 'Begin your reign'}</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    );
  }

  // =====================================================================
  // 7. PAUSE OVERLAY
  // =====================================================================
  return (
    <div className="overlay-screen" onPointerDown={(e) => e.stopPropagation()}>
      <div className="overlay-content" style={{ width: 'min(440px, 100%)' }}>
        <button
          type="button"
          className="help-close"
          aria-label="Resume game"
          onClick={() => onSetOverlay('none')}
        >
          <X size={19} />
        </button>

        <div className="overlay-kicker">
          <Shield size={15} /> {selectedLevel.name.toUpperCase()}
        </div>
        <h2>Game Paused</h2>
        <p className="overlay-subtitle">The island awaits your command.</p>

        {/* Audio Volume Slider */}
        <div className="mt-5 px-4 py-3 rounded border border-[#746955] bg-[#282522]/70 flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMute}
            className="text-[#ebd08a] hover:text-white"
            aria-label={profile.muted ? 'Unmute' : 'Mute'}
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
            className="bronze-range flex-1 cursor-pointer"
            aria-label="Master audio volume"
          />
          <span
            className="text-xs text-[#d7cab0] w-9 text-right"
            style={{ fontFamily: 'Georgia, serif' }}
          >
            {Math.round((profile.muted ? 0 : profile.volume) * 100)}%
          </span>
        </div>

        <div className="flex flex-col items-center gap-3 mt-6">
          <button
            type="button"
            className="primary-cta w-full"
            style={{ minHeight: 48, fontSize: 14 }}
            onClick={() => onSetOverlay('none')}
          >
            <Play size={16} fill="currentColor" />
            <span>Resume Reign</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5 w-full">
            <button
              type="button"
              className="secondary-cta"
              onClick={() => onSetOverlay('codex')}
            >
              <BookOpen size={14} /> Rune Codex
            </button>
            <button
              type="button"
              className="secondary-cta"
              onClick={() => onSetOverlay('help')}
            >
              <Swords size={14} /> Field Guide
            </button>
            <button
              type="button"
              className="secondary-cta"
              onClick={() => {
                onUnstick();
                onSetOverlay('none');
              }}
            >
              <Compass size={14} /> Unstick Steed
            </button>
            <button
              type="button"
              className="secondary-cta"
              onClick={onRestartLevel}
            >
              <RotateCcw size={14} /> Restart
            </button>
          </div>

          <button
            type="button"
            className="text-cta text-sm mt-2"
            onClick={onExitToMenu}
          >
            Abandon to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};
