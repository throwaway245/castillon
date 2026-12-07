import React, { useState } from 'react';
import {
  Axe,
  BookOpen,
  Castle,
  FastForward,
  Flag,
  Flame,
  Heart,
  Home,
  Moon,
  Mountain,
  Pause,
  Play,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Swords,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  Wind,
  Zap,
} from 'lucide-react';
import { BUILDABLE_TYPES, BUILDING_DEFS, SCHOOLS, SCHOOL_META } from '../game/data';
import type {
  BuildingType,
  FloatingToast,
  HudSnapshot,
  SpellId,
} from '../game/types';
import { CostRow, GoldIcon, RuneGemIcon, StoneIcon, WoodIcon } from './RuneIcon';

interface GameHUDProps {
  snap: HudSnapshot;
  muted: boolean;
  hideHudOverlay: boolean;
  toasts: FloatingToast[];
  onSetBuildMode: (type: BuildingType | null) => void;
  onStartNight: () => void;
  onToggleDayPause: () => void;
  onOpenDraft: () => void;
  onCastSpell: (id: SpellId) => void;
  onToggleRally: () => void;
  onDash: () => void;
  onToggleSpeed: () => void;
  onRotateCam: () => void;
  onToggleMute: () => void;
  onOpenCodex: () => void;
  onOpenPause: () => void;
}

const BuildingGlyph: React.FC<{ type: BuildingType; color: string }> = ({
  type,
  color,
}) => {
  const props = { size: 19, style: { color } };
  switch (type) {
    case 'tower':
      return <Sparkles {...props} />;
    case 'wall':
      return <Shield {...props} />;
    case 'homestead':
      return <Home {...props} />;
    case 'lumberyard':
      return <Axe {...props} />;
    case 'quarry':
      return <Mountain {...props} />;
    case 'mill':
      return <Wheat {...props} />;
    case 'barracks':
      return <Swords {...props} />;
    case 'shrine':
      return <Heart {...props} />;
    default:
      return <Castle {...props} />;
  }
};

const SpellGlyph: React.FC<{ id: SpellId; color: string }> = ({ id, color }) => {
  const props = { size: 17, style: { color } };
  if (id === 'arcane_nova') return <Sparkles {...props} />;
  if (id === 'solar_smite') return <Sun {...props} />;
  if (id === 'plague_twister') return <Wind {...props} />;
  return <Flame {...props} />;
};

export const GameHUD: React.FC<GameHUDProps> = ({
  snap,
  muted,
  hideHudOverlay,
  toasts,
  onSetBuildMode,
  onStartNight,
  onToggleDayPause,
  onOpenDraft,
  onCastSpell,
  onToggleRally,
  onDash,
  onToggleSpeed,
  onRotateCam,
  onToggleMute,
  onOpenCodex,
  onOpenPause,
}) => {
  const [hoverBuild, setHoverBuild] = useState<BuildingType | null>(null);

  if (snap.phase === 'menu') return null;

  const isNight = snap.phase === 'night' || snap.phase === 'dusk';
  const castlePct = Math.max(0, Math.min(100, (snap.castleHp / Math.max(1, snap.castleMaxHp)) * 100));
  const heroPct = Math.max(0, Math.min(100, (snap.heroHp / Math.max(1, snap.heroMaxHp)) * 100));
  const daySec = Math.ceil(snap.dayTimer);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* World-projected crisp floating loot / rune / explosion popups */}
      {!hideHudOverlay &&
        snap.floatingLabels.map((lb) => (
          <div
            key={lb.id}
            className="fixed -translate-x-1/2 -translate-y-1/2 font-extrabold text-xs tracking-wide whitespace-nowrap pointer-events-none"
            style={{
              left: lb.screenX,
              top: lb.screenY,
              color: lb.color,
              opacity: lb.opacity,
              textShadow: '0 2px 4px rgba(8,12,24,0.95), 0 0 8px rgba(0,0,0,0.6)',
            }}
          >
            {lb.text}
          </div>
        ))}

      {/* Directional Daytime Wave Preview Markers along screen edges / portals */}
      {!hideHudOverlay &&
        snap.phase === 'day' &&
        snap.waveMarkers.map((m) => (
          <div
            key={m.lane}
            className="fixed -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
            style={{ left: m.screenX, top: m.screenY }}
          >
            <div
              className={`px-2.5 py-1 rounded-full border shadow-lg flex items-center gap-1.5 text-[11px] font-black whitespace-nowrap backdrop-blur-sm ${
                m.hasBoss
                  ? 'bg-rose-950/90 border-amber-300 text-amber-200 animate-pulse'
                  : 'bg-[#2a1019]/88 border-rose-400/80 text-rose-100'
              }`}
            >
              <Skull size={12} className="text-rose-400 shrink-0" />
              <span>{m.totalCount}</span>
              <span className="text-[9.5px] font-bold text-rose-200/90 hidden sm:inline">
                {m.summary}
              </span>
            </div>
          </div>
        ))}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Top-Left: Resources & 4 Magic Runes */}
        <div className="pointer-events-auto flex flex-col gap-1.5" onPointerDown={(e) => e.stopPropagation()}>
          <div className="cast-pill rounded-2xl px-3 py-1.5 flex items-center gap-3 sm:gap-4 text-xs sm:text-sm font-black">
            <div className="flex items-center gap-1.5" title="Wood (+dawn yield)">
              <WoodIcon size={17} />
              <span className="text-amber-100">{snap.resources.wood}</span>
              {snap.dawnIncome.wood > 0 && (
                <span className="text-[10px] font-bold text-emerald-300">
                  +{snap.dawnIncome.wood}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5" title="Stone (+dawn yield)">
              <StoneIcon size={17} />
              <span className="text-slate-100">{snap.resources.stone}</span>
              {snap.dawnIncome.stone > 0 && (
                <span className="text-[10px] font-bold text-emerald-300">
                  +{snap.dawnIncome.stone}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5" title="Gold (+dawn yield)">
              <GoldIcon size={17} />
              <span className="text-yellow-300">{snap.resources.gold}</span>
              {snap.dawnIncome.gold > 0 && (
                <span className="text-[10px] font-bold text-emerald-300">
                  +{snap.dawnIncome.gold}
                </span>
              )}
            </div>
            <span className="text-slate-600 hidden sm:inline">|</span>
            <div
              className="hidden sm:flex items-center gap-1 text-sky-200 text-xs"
              title="Villager Workers"
            >
              <Users size={14} /> {snap.villagers}
            </div>
            {snap.soldiersMax > 0 && (
              <div
                className="hidden sm:flex items-center gap-1 text-blue-300 text-xs"
                title="Knights & Tower Golems"
              >
                <Swords size={14} /> {snap.soldiersAlive}/{snap.soldiersMax}
              </div>
            )}
          </div>

          {/* 4 Magic School Rune Counter Strip */}
          <div className="cast-pill rounded-xl px-2.5 py-1 inline-flex items-center gap-2.5 w-fit">
            <span className="text-[9.5px] font-black uppercase tracking-wider text-amber-200/75 hidden sm:inline">
              Runes
            </span>
            {SCHOOLS.map((school) => (
              <div
                key={school}
                className="flex items-center gap-1 text-xs font-black"
                title={`${SCHOOL_META[school].name} Runes — ${SCHOOL_META[school].trait}`}
              >
                <RuneGemIcon school={school} size={15} />
                <span
                  style={{
                    color:
                      snap.runes[school] > 0
                        ? SCHOOL_META[school].lightColor
                        : '#64748b',
                  }}
                >
                  {snap.runes[school]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top-Center: Day/Night Dial & Castle Integrity */}
        <div
          className="pointer-events-auto flex flex-col items-center gap-1.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="cast-pill rounded-2xl px-4 py-1.5 flex items-center gap-3">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                isNight
                  ? 'bg-indigo-950 border-indigo-400/70 text-indigo-200'
                  : 'bg-amber-400/20 border-amber-300 text-amber-300'
              }`}
            >
              {isNight ? <Moon size={15} /> : <Sun size={16} />}
            </div>

            <div className="text-center leading-tight">
              <div className="font-display font-black text-xs sm:text-sm tracking-wider text-amber-100">
                {isNight ? `NIGHT ${snap.night}` : `DAY ${snap.night}`}
                {!snap.isEndless && (
                  <span className="text-slate-400 font-bold">
                    /{snap.totalNights}
                  </span>
                )}
              </div>
              <div className="text-[10px] font-extrabold text-slate-300">
                {isNight
                  ? `${snap.enemiesRemaining} foes remaining`
                  : snap.dayTimerPaused
                    ? 'Timer Paused'
                    : `Nightfall in ${daySec}s`}
              </div>
            </div>

            {snap.phase === 'day' && (
              <button
                onClick={onToggleDayPause}
                className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-amber-200 border border-slate-600/70 cursor-pointer"
                title={snap.dayTimerPaused ? 'Resume day timer' : 'Hold day timer while planning'}
              >
                {snap.dayTimerPaused ? <Play size={12} /> : <Pause size={12} />}
              </button>
            )}
          </div>

          {/* Castle Keep HP mini bar */}
          <div
            className="cast-pill rounded-full px-3 py-1 flex items-center gap-2 text-[10px] font-extrabold"
            title="Castle Keep Integrity"
          >
            <Castle size={12} className="text-sky-300" />
            <div className="w-28 sm:w-36 h-1.5 rounded-full bg-slate-950 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${castlePct}%`,
                  background:
                    castlePct > 50
                      ? 'linear-gradient(90deg,#3b82f6,#7dd3fc)'
                      : castlePct > 25
                        ? 'linear-gradient(90deg,#f59e0b,#fde047)'
                        : 'linear-gradient(90deg,#ef4444,#fb7185)',
                }}
              />
            </div>
            <span className="text-amber-50">
              {snap.castleHp}/{snap.castleMaxHp}
            </span>
          </div>

          {/* Boss Health Bar! */}
          {snap.bossName && !hideHudOverlay && (
            <div className="mt-1 cast-panel rounded-2xl px-4 py-2 w-72 sm:w-96 border-rose-400/80 animate-pop-in">
              <div className="flex items-center justify-between text-[11px] font-black text-amber-200 mb-1">
                <span className="font-display tracking-wider flex items-center gap-1.5 text-rose-200">
                  <Skull size={14} className="text-rose-400" />
                  {snap.bossName.toUpperCase()}
                </span>
                <span>
                  {snap.bossHp} / {snap.bossMaxHp}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-950 overflow-hidden border border-rose-400/50">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 via-orange-500 to-amber-300 transition-all duration-100"
                  style={{
                    width: `${Math.max(0, (snap.bossHp / Math.max(1, snap.bossMaxHp)) * 100)}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* Pulsing Golden Morning Draft Button */}
          {snap.draftReady && !snap.draftOpen && !hideHudOverlay && (
            <button
              onClick={onOpenDraft}
              className="mt-1 cast-btn-gold animate-pulse-gold rounded-full px-4 py-1.5 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles size={14} /> Choose Morning Draft!
            </button>
          )}
        </div>

        {/* Top-Right: Early Nightfall Trigger & Utility Buttons */}
        <div
          className="pointer-events-auto flex flex-col items-end gap-1.5"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-1.5">
            {snap.phase === 'day' && (
              <button
                onClick={onStartNight}
                className="cast-btn-gold rounded-xl px-3 py-1.5 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                title="Trigger Nightfall immediately (Space)"
              >
                <Moon size={14} />
                <span className="hidden sm:inline">Start Night</span>
                {snap.earlyNightBonus > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-950/25">
                    +{snap.earlyNightBonus}g
                  </span>
                )}
              </button>
            )}
            <button
              onClick={onToggleSpeed}
              className={`cast-pill px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer ${
                snap.speedMult === 2
                  ? 'border-amber-300 text-amber-300'
                  : 'text-slate-200 hover:border-amber-200/60'
              }`}
              title="Toggle 1× / 2× Speed"
            >
              <FastForward size={13} />
              {snap.speedMult}×
            </button>
            <button
              onClick={onRotateCam}
              className="cast-pill p-2 rounded-xl text-slate-200 hover:border-amber-200/60 cursor-pointer hidden sm:flex"
              title="Rotate Camera ([ / ] or Middle-Drag)"
            >
              <RotateCw size={14} />
            </button>
            <button
              onClick={onOpenCodex}
              className="cast-pill p-2 rounded-xl text-violet-200 hover:border-amber-200/60 cursor-pointer"
              title="Tower Rune Codex"
            >
              <BookOpen size={14} />
            </button>
            <button
              onClick={onToggleMute}
              className="cast-pill p-2 rounded-xl text-amber-100 hover:border-amber-200/60 cursor-pointer"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
            <button
              onClick={onOpenPause}
              className="cast-pill p-2 rounded-xl text-amber-100 hover:border-amber-200/60 cursor-pointer"
              title="Pause Menu"
            >
              <Pause size={14} />
            </button>
          </div>

          {/* Subtle Exploration Tracker during Day */}
          {snap.phase === 'day' && (snap.campsRemaining > 0 || snap.shrinesRemaining > 0) && (
            <div className="cast-pill rounded-full px-2.5 py-0.5 text-[10px] font-bold text-amber-100/85 flex items-center gap-2">
              {snap.shrinesRemaining > 0 && (
                <span>◇ {snap.shrinesRemaining} Shrines</span>
              )}
              {snap.campsRemaining > 0 && (
                <span>⚔ {snap.campsRemaining} Camps</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Center Announcement Banner */}
      {snap.bannerMessage && !hideHudOverlay && (
        <div className="fixed top-28 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="cast-pill rounded-full px-5 py-1.5 font-display font-extrabold text-xs sm:text-sm tracking-[0.14em] text-amber-200 border-amber-300/70 shadow-xl animate-pop-in whitespace-nowrap">
            {snap.bannerMessage}
          </div>
        </div>
      )}

      {/* Subtle First-Play Micro Hint (auto-dismisses when player builds or clicks a tower) */}
      {snap.showHint && snap.phase === 'day' && !hideHudOverlay && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="cast-pill rounded-full px-4 py-1 text-[11px] font-bold text-amber-100/95 border-amber-300/50 whitespace-nowrap">
            Click your <strong className="text-violet-300">Watchtower</strong> to socket{' '}
            <strong className="text-amber-300">Magic Runes</strong> • Ride near trees/rocks with{' '}
            <strong className="text-emerald-300">WASD</strong> to harvest!
          </div>
        </div>
      )}

      {/* Placement Mode Banner */}
      {snap.buildMode && !hideHudOverlay && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 pointer-events-auto">
          <div className="cast-pill rounded-full px-4 py-1.5 text-xs font-extrabold text-emerald-200 border-emerald-400/60 flex items-center gap-3">
            <span>
              Placing <strong className="text-white">{BUILDING_DEFS[snap.buildMode].name}</strong>{' '}
              — Left-click anywhere green
            </span>
            <button
              onClick={() => onSetBuildMode(null)}
              className="px-2 py-0.5 rounded-full bg-slate-800 hover:bg-slate-700 text-[10px] text-amber-200 cursor-pointer"
            >
              Cancel (RMB)
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM HUD (Hidden cleanly when menus/draft open so cooldowns never bleed through!) */}
      {!hideHudOverlay && (
        <div className="fixed bottom-3 left-3 right-3 flex flex-col md:flex-row items-center md:items-end justify-between gap-2.5">
          {/* Bottom-Left: Wizard HP + Active Magic Spells & Rally */}
          <div
            className="pointer-events-auto flex flex-col gap-1.5 order-2 md:order-1"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {/* Wizard Health Pill */}
            <div className="cast-pill rounded-xl px-2.5 py-1 flex items-center gap-2 text-[11px] font-extrabold w-fit">
              <Heart
                size={13}
                className={snap.heroDead ? 'text-slate-500' : 'text-rose-400'}
                fill="currentColor"
              />
              <div className="w-28 h-2 rounded-full bg-slate-950 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${heroPct}%`,
                    background: 'linear-gradient(90deg,#e11d48,#fb7185)',
                  }}
                />
              </div>
              <span className="text-amber-50">
                {snap.heroDead ? 'Respawns at Dawn' : `${snap.heroHp}/${snap.heroMaxHp}`}
              </span>
            </div>

            {/* Spells + Dash + Rally Row */}
            <div className="flex items-center gap-1.5">
              {snap.spells.map((sp) => {
                const locked = sp.level <= 0;
                const onCd = sp.cooldown > 0;
                return (
                  <button
                    key={sp.id}
                    disabled={locked || onCd || snap.heroDead}
                    onClick={() => onCastSpell(sp.id)}
                    title={`${sp.name} [${sp.hotkey}] — ${sp.desc}`}
                    className={`relative w-11 h-11 rounded-xl border-2 flex flex-col items-center justify-center transition ${
                      locked
                        ? 'bg-slate-950/75 border-slate-800 opacity-45 cursor-not-allowed'
                        : onCd
                          ? 'bg-slate-900/90 border-slate-600 cursor-not-allowed'
                          : 'cast-btn-slate cursor-pointer hover:scale-105'
                    }`}
                    style={{
                      borderColor: !locked && !onCd ? `${sp.color}aa` : undefined,
                    }}
                  >
                    <SpellGlyph id={sp.id} color={locked ? '#64748b' : sp.color} />
                    <span className="text-[9px] font-black text-slate-200 leading-none mt-0.5">
                      {sp.hotkey}
                    </span>
                    {onCd && (
                      <span className="absolute inset-0 rounded-lg bg-slate-950/75 flex items-center justify-center text-xs font-black text-amber-200">
                        {Math.ceil(sp.cooldown)}
                      </span>
                    )}
                    {sp.level > 1 && !onCd && (
                      <span className="absolute -top-1 -right-1 px-1 rounded bg-amber-400 text-slate-950 text-[8px] font-black">
                        {sp.level}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Dash [Shift] */}
              <button
                onClick={onDash}
                disabled={snap.dashCooldown > 0 || snap.heroDead}
                title="Gallop Blink / Dash [Shift]"
                className="relative w-11 h-11 rounded-xl cast-btn-slate flex flex-col items-center justify-center cursor-pointer disabled:opacity-55"
              >
                <Zap size={16} className="text-amber-300" />
                <span className="text-[8px] font-black text-slate-200 leading-none mt-0.5">
                  SHF
                </span>
                {snap.dashCooldown > 0 && (
                  <span className="absolute inset-0 rounded-lg bg-slate-950/70 flex items-center justify-center text-[11px] font-black text-amber-200">
                    {snap.dashCooldown.toFixed(1)}
                  </span>
                )}
              </button>

              {/* Rally Knights [R] */}
              <button
                onClick={onToggleRally}
                title="Rally Barracks Swordsmen [R]: Follow Wizard / Hold Position"
                className={`w-11 h-11 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer transition ${
                  snap.rallyFollowing
                    ? 'bg-blue-600/90 border-sky-200 text-white shadow-[0_0_12px_rgba(96,165,250,0.6)]'
                    : 'cast-btn-slate text-sky-200'
                }`}
              >
                <Flag size={15} />
                <span className="text-[8px] font-black leading-none mt-0.5">R</span>
              </button>
            </div>
          </div>

          {/* Bottom-Center: Compact Free-Build Dock (1–8) */}
          <div
            className="pointer-events-auto relative flex flex-col items-center order-1 md:order-2"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {/* Hover tooltip card */}
            {hoverBuild && (
              <div className="mb-2 cast-panel rounded-xl px-3.5 py-2 text-left max-w-xs animate-pop-in">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display font-extrabold text-xs text-amber-200">
                    {BUILDING_DEFS[hoverBuild].name}
                  </span>
                  <span className="text-[10px] font-black px-1.5 rounded bg-slate-800 text-slate-300">
                    Key {BUILDING_DEFS[hoverBuild].hotkey}
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-300 mt-0.5 leading-snug">
                  {BUILDING_DEFS[hoverBuild].shortDesc}
                </p>
                <div className="mt-1.5">
                  <CostRow
                    wood={BUILDING_DEFS[hoverBuild].cost.wood}
                    stone={BUILDING_DEFS[hoverBuild].cost.stone}
                    gold={BUILDING_DEFS[hoverBuild].cost.gold}
                    have={snap.resources}
                    compact
                  />
                </div>
              </div>
            )}

            <div className="cast-panel rounded-2xl p-1.5 flex items-center gap-1 sm:gap-1.5">
              {BUILDABLE_TYPES.map((type) => {
                const def = BUILDING_DEFS[type];
                const affordable =
                  snap.resources.wood >= def.cost.wood &&
                  snap.resources.stone >= def.cost.stone &&
                  snap.resources.gold >= def.cost.gold;
                const active = snap.buildMode === type;
                return (
                  <button
                    key={type}
                    onMouseEnter={() => setHoverBuild(type)}
                    onMouseLeave={() => setHoverBuild(null)}
                    onClick={() => onSetBuildMode(type)}
                    className={`relative w-12 h-13 sm:w-14 sm:h-14 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/25 border-emerald-300 -translate-y-1 shadow-[0_0_16px_rgba(74,222,128,0.4)]'
                        : affordable
                          ? 'bg-slate-800/85 border-slate-600/80 hover:border-amber-300 hover:-translate-y-0.5'
                          : 'bg-slate-950/75 border-slate-800 opacity-50'
                    }`}
                  >
                    <span className="absolute top-0.5 left-1 text-[8.5px] font-black text-slate-400">
                      {def.hotkey}
                    </span>
                    <BuildingGlyph type={type} color={def.accentColor} />
                    <span className="text-[8.5px] sm:text-[9px] font-extrabold text-amber-50 leading-none truncate max-w-[92%]">
                      {def.name.split(' ').pop()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right spacer for balanced dock symmetry on desktop */}
          <div className="hidden md:block w-52 order-3" />
        </div>
      )}

      {/* Achievement Toast Notifications */}
      <div className="fixed bottom-24 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="cast-panel rounded-2xl px-4 py-2.5 border-amber-300/80 max-w-xs animate-pop-in"
          >
            <div className="text-xs font-display font-black text-amber-200">
              {t.title}
            </div>
            <div className="text-[11px] font-semibold text-slate-200 mt-0.5">
              {t.subtitle}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
