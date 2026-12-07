import React from 'react';
import {
  Axe,
  BookOpen,
  Castle,
  CircleHelp,
  Coins,
  Compass,
  FastForward,
  Flag,
  Flame,
  Hammer,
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
  TreePine,
  UsersRound,
  Volume2,
  VolumeX,
  WandSparkles,
  Wheat,
  Wind,
  Zap,
} from 'lucide-react';
import wizardPortraitUrl from '../assets/wizard-portrait.jpg';
import { BUILDABLE_TYPES, BUILDING_DEFS, SCHOOLS, SCHOOL_META } from '../game/data';
import type {
  BuildingType,
  FloatingToast,
  HudSnapshot,
  SpellId,
} from '../game/types';
import { GoldIcon, RuneGlyph, StoneIcon, WoodIcon } from './RuneIcon';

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
  onOpenHelp: () => void;
  onOpenPause: () => void;
}

const SHORT_NAMES: Record<BuildingType, string> = {
  castle: 'Keep',
  tower: 'Tower',
  wall: 'Wall',
  homestead: 'Cottage',
  lumberyard: 'Lumber',
  quarry: 'Quarry',
  mill: 'Farm Mill',
  barracks: 'Barracks',
  shrine: 'Shrine',
};

const BuildGlyph: React.FC<{ type: BuildingType; size?: number }> = ({
  type,
  size = 21,
}) => {
  const sw = 1.65;
  if (type === 'tower') return <Castle size={size} strokeWidth={sw} />;
  if (type === 'wall') return <Shield size={size} strokeWidth={sw} />;
  if (type === 'homestead') return <Home size={size} strokeWidth={sw} />;
  if (type === 'lumberyard') return <Axe size={size} strokeWidth={sw} />;
  if (type === 'quarry') return <Mountain size={size} strokeWidth={sw} />;
  if (type === 'mill') return <Wheat size={size} strokeWidth={sw} />;
  if (type === 'barracks') return <Swords size={size} strokeWidth={sw} />;
  return <Heart size={size} strokeWidth={sw} />;
};

const SpellGlyph: React.FC<{ id: SpellId; size?: number }> = ({ id, size = 21 }) => {
  const sw = 1.65;
  if (id === 'arcane_nova') return <WandSparkles size={size} strokeWidth={sw} />;
  if (id === 'solar_smite') return <Heart size={size} strokeWidth={sw} />;
  if (id === 'plague_twister') return <Wind size={size} strokeWidth={sw} />;
  return <Flame size={size} strokeWidth={sw} />;
};

function formatTime(seconds: number) {
  const val = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(val / 60)}:${String(val % 60).padStart(2, '0')}`;
}

const RealmMiniMap: React.FC<{ snap: HudSnapshot }> = ({ snap }) => {
  const mm = snap.minimap;
  const span = Math.max(mm.islandHalfW, mm.islandHalfD) + 5.5;
  const scale = 78 / span;
  const cx = 110;
  const cy = 110;
  const cos = Math.cos(-mm.camYaw);
  const sin = Math.sin(-mm.camYaw);

  const project = (x: number, z: number): [number, number] => {
    const rx = x * cos - z * sin;
    const rz = x * sin + z * cos;
    return [cx + rx * scale, cy + rz * scale];
  };

  const outlinePath =
    mm.outline.length > 0
      ? `M ${mm.outline
          .map(([x, z]) => {
            const [px, py] = project(x, z);
            return `${px.toFixed(1)} ${py.toFixed(1)}`;
          })
          .join(' L ')} Z`
      : '';

  const [hx, hy] = project(mm.hero.x, mm.hero.z);
  const [kx, ky] = project(0, 0);

  return (
    <div className="minimap-shell" aria-label="Realm map">
      <div className="map-heading">
        {snap.levelName.toUpperCase()}{' '}
        <span>DAY {String(snap.night).padStart(2, '0')}</span>
      </div>
      <svg
        className="minimap-svg"
        viewBox="0 0 220 220"
        role="img"
        aria-label="Live map showing island, roads, castle, towers, wizard and enemies"
      >
        <defs>
          <clipPath id="realm-map-clip">
            <circle cx="110" cy="110" r="87" />
          </clipPath>
          <radialGradient id="realm-sea-shade">
            <stop offset="0%" stopColor="#4c706a" />
            <stop offset="100%" stopColor="#2c4542" />
          </radialGradient>
        </defs>

        {/* Ornate Antique Bronze Bezel (signature /art-style framing) */}
        <circle cx="110" cy="110" r="107" fill="#342d2b" stroke="#9d906e" strokeWidth="2" />
        <circle cx="110" cy="110" r="94" fill="#c7c29c" stroke="#514c3c" strokeWidth="3" />

        <g clipPath="url(#realm-map-clip)">
          <circle cx="110" cy="110" r="87" fill="url(#realm-sea-shade)" />

          {/* Island Cliff Shadow */}
          {outlinePath && (
            <path
              d={outlinePath}
              transform="translate(0, 4)"
              fill="#46404d"
              opacity="0.72"
            />
          )}

          {/* Painted Parchment Meadow Silhouette */}
          {outlinePath && (
            <path
              d={outlinePath}
              fill="#a39770"
              stroke="#514a42"
              strokeWidth="1.6"
            />
          )}

          {/* Winding Sand Roads */}
          {mm.roads.map((pts, ri) => {
            const d = `M ${pts
              .map(([x, z]) => {
                const [px, py] = project(x, z);
                return `${px.toFixed(1)} ${py.toFixed(1)}`;
              })
              .join(' L ')}`;
            return (
              <g key={`rd-${ri}`}>
                <path
                  d={d}
                  fill="none"
                  stroke="#d5c095"
                  strokeWidth="6"
                  opacity="0.82"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={d}
                  fill="none"
                  stroke="#92785e"
                  strokeWidth="0.9"
                  opacity="0.5"
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Inner Village Promenade Ring */}
          <circle
            cx={kx}
            cy={ky}
            r={9.0 * scale}
            fill="none"
            stroke="#d5c095"
            strokeWidth="2.8"
            opacity="0.45"
          />

          {/* Perimeter Olive Trees */}
          {mm.trees.map(([tx, tz], ti) => {
            const [px, py] = project(tx, tz);
            return (
              <circle
                key={`tr-${ti}`}
                cx={px}
                cy={py}
                r="2.4"
                fill="#526b55"
                stroke="#304236"
                strokeWidth="0.55"
                opacity="0.9"
              />
            );
          })}

          {/* Monolithic Portals */}
          {mm.portals.map((pt, pi) => {
            const [px, py] = project(pt.x, pt.z);
            return (
              <circle
                key={`pt-${pi}`}
                cx={px}
                cy={py}
                r="4.1"
                fill="#8e77ad"
                stroke="#372d47"
                strokeWidth="1.2"
              />
            );
          })}

          {/* Free Rune Shrines */}
          {mm.shrines.map((sh, si) => {
            const [px, py] = project(sh.x, sh.z);
            return (
              <rect
                key={`sh-${si}`}
                x={px - 2.3}
                y={py - 2.3}
                width="4.6"
                height="4.6"
                transform={`rotate(45 ${px} ${py})`}
                fill={SCHOOL_META[sh.school].color}
                stroke="#29241e"
                strokeWidth="0.8"
              />
            );
          })}

          {/* Twist hazards & mana wells */}
          {(mm.hazards ?? []).map((hz, hi) => {
            const [px, py] = project(hz.x, hz.z);
            return (
              <circle
                key={`hz-${hi}`}
                cx={px}
                cy={py}
                r="3.6"
                fill="none"
                stroke={snap.twist?.color ?? '#ff6a2a'}
                strokeWidth="1.4"
                className="mm-hazard"
              />
            );
          })}

          {/* Neutral Treasure Camps */}
          {mm.camps.map((cp, ci) => {
            const [px, py] = project(cp.x, cp.z);
            return (
              <rect
                key={`cp-${ci}`}
                x={px - 2.6}
                y={py - 2.6}
                width="5.2"
                height="5.2"
                fill="#dfb960"
                stroke="#4f3a1e"
                strokeWidth="0.9"
              />
            );
          })}

          {/* Placed Structures */}
          {mm.buildings.map((b, bi) => {
            if (b.type === 'castle') return null;
            const [px, py] = project(b.x, b.z);
            if (b.type === 'tower') {
              return (
                <circle
                  key={`b-${bi}`}
                  cx={px}
                  cy={py}
                  r="3.4"
                  fill={b.color ?? '#9fd0e2'}
                  stroke="#2a3940"
                  strokeWidth="1.1"
                />
              );
            }
            if (b.type === 'wall') {
              return (
                <circle
                  key={`b-${bi}`}
                  cx={px}
                  cy={py}
                  r="2.1"
                  fill="#cec6ae"
                  stroke="#4a443c"
                  strokeWidth="0.7"
                />
              );
            }
            return (
              <rect
                key={`b-${bi}`}
                x={px - 2.6}
                y={py - 2.2}
                width="5.2"
                height="4.4"
                rx="0.8"
                fill={b.type === 'barracks' ? '#66819c' : '#bd6d51'}
                stroke="#3b312a"
                strokeWidth="0.8"
              />
            );
          })}

          {/* Central Castle Keep Crest */}
          <g transform={`translate(${kx}, ${ky})`}>
            <path
              d="M -8 -2 L 0 -9 L 8 -2 L 8 9 L -8 9 Z"
              fill="#d5caab"
              stroke="#453b35"
              strokeWidth="1.5"
            />
            <path
              d="M -9.5 -1 L 0 -10.5 L 9.5 -1 Z"
              fill="#5a7694"
              stroke="#3b332e"
              strokeWidth="1.4"
            />
          </g>

          {/* Active Enemies */}
          {mm.enemies.map((e, ei) => {
            const [px, py] = project(e.x, e.z);
            return (
              <circle
                key={`e-${ei}`}
                cx={px}
                cy={py}
                r={e.isBoss ? 4.8 : e.isNeutral ? 2.0 : 2.8}
                fill={e.isBoss ? '#f0a65a' : e.isNeutral ? '#b8766a' : '#df6c66'}
                stroke="#452427"
                strokeWidth="0.9"
              />
            );
          })}

          {/* Mounted Wizard Marker */}
          <circle
            cx={hx}
            cy={hy}
            r="4.8"
            fill="#f4ebd0"
            stroke="#446c91"
            strokeWidth="2.1"
          />
        </g>

        {/* Rim Detail & Decorative Gauge Arc from /art-style */}
        <circle cx="110" cy="110" r="87" fill="none" stroke="#e6dbb4" strokeWidth="5" />
        <path
          d="M 17 92 A 96 96 0 0 1 32 58"
          fill="none"
          stroke="#89b5c8"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M 16 97 l -10 -7 13 -7 8 7 Z"
          fill="#c4e0dd"
          stroke="#485d60"
          strokeWidth="1.8"
        />
        <path d="M 110 18 l -5 -8 h 10 Z" fill="#efe3b5" />
      </svg>
      <span className="map-decoration map-decoration-one" title="Watchtower hotkey">1</span>
      <span className="map-decoration map-decoration-two" title="Stone Wall hotkey">2</span>
      <span className="map-decoration map-decoration-three" title="Cottage hotkey">3</span>
    </div>
  );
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
  onOpenHelp,
  onOpenPause,
}) => {
  if (snap.phase === 'menu' || hideHudOverlay) return null;

  const isNight = snap.phase === 'night' || snap.phase === 'dusk';
  const dayPct =
    snap.dayDuration > 0
      ? Math.max(0, Math.min(100, (1 - snap.dayTimer / snap.dayDuration) * 100))
      : 0;
  const wavePct =
    snap.enemiesTotal > 0
      ? Math.max(0, Math.min(100, (1 - snap.enemiesRemaining / snap.enemiesTotal) * 100))
      : 0;

  const castlePct = Math.max(
    0,
    Math.min(100, (snap.castleHp / Math.max(1, snap.castleMaxHp)) * 100)
  );
  const heroPct = Math.max(
    0,
    Math.min(100, (snap.heroHp / Math.max(1, snap.heroMaxHp)) * 100)
  );

  const visibleSpells = snap.spells.filter((s) => s.level > 0);

  return (
    <div className="hud-layer">
      {/* Projected World-Space Floating Resource & Damage Numbers */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {snap.floatingLabels.map((lb) => (
          <div
            key={lb.id}
            style={{
              position: 'absolute',
              left: lb.screenX,
              top: lb.screenY,
              opacity: lb.opacity,
              color: lb.color,
              transform: 'translate(-50%, -50%)',
              fontFamily: "'IM Fell English', Georgia, serif",
              fontSize: '15px',
              fontWeight: 700,
              textShadow: '0 2px 3px rgba(24, 20, 17, 0.92), 0 0 1px #241f1b',
              whiteSpace: 'nowrap',
            }}
          >
            {lb.text}
          </div>
        ))}

        {/* Portal Threat Preview Markers during Day */}
        {snap.phase === 'day' &&
          snap.waveMarkers
            .filter((m) => m.visible && m.totalCount > 0)
            .map((m) => (
              <div
                key={`wm-${m.lane}`}
                className="wave-marker"
                style={{ left: m.screenX, top: m.screenY }}
              >
                {m.hasBoss ? <Skull size={12} color="#f0b169" /> : <Swords size={11} color="#e59a8e" />}
                <span>{m.summary}</span>
              </div>
            ))}
      </div>

      {/* Top-Left Brand Crest */}
      <div className="hud-brand">
        <span className="hud-brand-name">CASTILLON</span>
        <span className="hud-brand-sub">A KINGDOM WORTH DEFENDING</span>
      </div>

      {/* Top-Center Signature Hanging Medallion HUD */}
      <div className="top-hud" aria-label="Runes, day medallion, and resources">
        <div className="top-hud-section rune-hud">
          {SCHOOLS.map((school) => (
            <div
              key={school}
              className={`rune-counter rune-${school}`}
              title={`${SCHOOL_META[school].name} runes: ${snap.runes[school]} — ${SCHOOL_META[school].trait}`}
            >
              <span className="rune-orb">
                <RuneGlyph school={school} size={19} />
              </span>
              <small>{snap.runes[school]}</small>
            </div>
          ))}
        </div>

        <div
          className={`day-medallion ${isNight ? 'medallion-night' : ''}`}
          title={`${isNight ? 'Night' : 'Day'} ${snap.night}${snap.totalNights > 0 ? ` of ${snap.totalNights}` : ' (Endless)'}`}
        >
          {isNight ? (
            <Moon size={22} strokeWidth={1.8} />
          ) : (
            <Sun size={23} strokeWidth={1.8} />
          )}
          <span>{String(snap.night).padStart(2, '0')}</span>
          {snap.totalNights > 0 && <small>OF {String(snap.totalNights).padStart(2, '0')}</small>}
        </div>

        <div className="top-hud-section resource-hud">
          <div
            className="resource-counter resource-gold"
            title={`Gold: ${snap.resources.gold} (+${snap.dawnIncome.gold} each dawn)`}
          >
            <span className="res-icon">
              <Coins size={17} strokeWidth={2} />
            </span>
            {snap.dawnIncome.gold > 0 && (
              <em className="res-income-tag">+{snap.dawnIncome.gold}</em>
            )}
            <span>{snap.resources.gold}</span>
          </div>

          <div
            className="resource-counter resource-wood"
            title={`Wood: ${snap.resources.wood} (+${snap.dawnIncome.wood} each dawn)`}
          >
            <span className="res-icon">
              <TreePine size={17} strokeWidth={2} />
            </span>
            {snap.dawnIncome.wood > 0 && (
              <em className="res-income-tag">+{snap.dawnIncome.wood}</em>
            )}
            <span>{snap.resources.wood}</span>
          </div>

          <div
            className="resource-counter resource-stone"
            title={`Stone: ${snap.resources.stone} (+${snap.dawnIncome.stone} each dawn)`}
          >
            <span className="res-icon">
              <Mountain size={17} strokeWidth={2} />
            </span>
            {snap.dawnIncome.stone > 0 && (
              <em className="res-income-tag">+{snap.dawnIncome.stone}</em>
            )}
            <span>{snap.resources.stone}</span>
          </div>

          <div
            className="resource-counter resource-people"
            title={`Villager workers: ${snap.villagers}`}
          >
            <span className="res-icon">
              <UsersRound size={17} strokeWidth={2} />
            </span>
            <span>{snap.villagers}</span>
          </div>

          {snap.soldiersMax > 0 && (
            <div
              className="resource-counter resource-soldiers"
              title={`Knights alive: ${snap.soldiersAlive} / ${snap.soldiersMax}`}
            >
              <span className="res-icon">
                <Swords size={16} strokeWidth={2} />
              </span>
              <span>
                {snap.soldiersAlive}
                <b>/</b>
                {snap.soldiersMax}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Top-Left Phase Readout & Controls Hint */}
      <div className="phase-readout">
        <div className="phase-name">
          {isNight ? <Moon size={15} /> : <Sun size={15} />}
          <span>{isNight ? `NIGHT ${snap.night}` : `DAY ${snap.night}`}</span>
          {snap.phase === 'day' && (
            <button
              type="button"
              className="phase-pause-btn"
              onClick={onToggleDayPause}
              title={snap.dayTimerPaused ? 'Resume day timer' : 'Hold day timer to build freely'}
              aria-label={snap.dayTimerPaused ? 'Resume day timer' : 'Pause day timer'}
            >
              {snap.dayTimerPaused ? <Play size={10} fill="currentColor" /> : <Pause size={10} fill="currentColor" />}
            </button>
          )}
        </div>
        <div className="phase-subtitle">
          {isNight
            ? `${snap.enemiesRemaining} INVADERS REMAIN`
            : snap.dayTimerPaused
              ? 'TIMER HELD — BUILD AT WILL'
              : `${formatTime(snap.dayTimer)} UNTIL NIGHTFALL`}
        </div>
        <div className="phase-track">
          <span style={{ width: `${isNight ? wavePct : dayPct}%` }} />
        </div>
      </div>

      <div className="game-hint">
        <span className="hint-diamond" />
        {isNight ? (
          <>
            DEFEND THE KEEP <span className="hint-separator">/</span> HOLD CLICK TO CAST <span className="hint-separator">/</span> SHIFT TO DASH
          </>
        ) : (
          <>
            WASD TO RIDE <span className="hint-separator">/</span> RIDE NEAR TREES &amp; CRYSTALS TO GATHER <span className="hint-separator">/</span> CLICK TOWERS FOR RUNES
          </>
        )}
      </div>

      {(snap.campsRemaining > 0 || snap.shrinesRemaining > 0) && snap.phase === 'day' && (
        <div className="world-objectives">
          {snap.shrinesRemaining > 0 && (
            <span>
              <Sparkles size={11} color="#e9cc74" /> {snap.shrinesRemaining} Rune Shrine
              {snap.shrinesRemaining === 1 ? '' : 's'}
            </span>
          )}
          {snap.campsRemaining > 0 && (
            <span>
              <Compass size={11} color="#d7a66d" /> {snap.campsRemaining} Raider Camp
              {snap.campsRemaining === 1 ? '' : 's'}
            </span>
          )}
        </div>
      )}

      {/* Realm Twist & Royal Decree Panel */}
      {snap.twist && (
        <div className="twist-panel" style={{ ['--twist-color' as string]: snap.twist.color }}>
          <div className="twist-head">
            <span className="twist-dot" />
            <span className="twist-name">{snap.twist.name}</span>
          </div>
          <div className="twist-status">{snap.twist.status}</div>
          <div className="twist-detail">{snap.twist.detail}</div>
          {snap.objective && (
            <div className="decree-card">
              <div className="decree-kicker">
                ROYAL DECREE {snap.objective.index}/{snap.objective.total}
              </div>
              <div className="decree-title">{snap.objective.title}</div>
              <div className="decree-reward">Reward: {snap.objective.reward}</div>
            </div>
          )}
        </div>
      )}

      {/* Top-Right Circular Action Buttons */}
      <div className="top-actions">
        <button
          type="button"
          className={snap.speedMult === 2 ? 'is-active' : ''}
          title="Toggle simulation speed (1× / 2×)"
          aria-label="Toggle speed"
          onClick={onToggleSpeed}
        >
          <FastForward size={14} className="mr-0.5" />
          {snap.speedMult}×
        </button>
        <button
          type="button"
          title="Rotate camera view ([ / ] or middle-drag)"
          aria-label="Rotate camera"
          onClick={onRotateCam}
        >
          <RotateCw size={15} />
        </button>
        <button
          type="button"
          title={muted ? 'Unmute audio' : 'Mute audio'}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          onClick={onToggleMute}
        >
          {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        </button>
        <button
          type="button"
          title="Rune Alchemy Codex"
          aria-label="Open Rune Codex"
          onClick={onOpenCodex}
        >
          <BookOpen size={15} />
        </button>
        <button
          type="button"
          title="How to play"
          aria-label="How to play"
          onClick={onOpenHelp}
        >
          <CircleHelp size={16} />
        </button>
        <button
          type="button"
          title="Pause game (Esc)"
          aria-label="Pause game"
          onClick={onOpenPause}
        >
          <Pause size={15} fill="currentColor" />
        </button>
      </div>

      {/* Boss Health Banner */}
      {snap.bossName && snap.bossMaxHp > 0 && (
        <div className="boss-bar-wrap">
          <div className="boss-bar-title">
            <span className="inline-flex items-center gap-1.5">
              <Skull size={14} color="#e59d63" />
              {snap.bossName}
            </span>
            <span style={{ fontFamily: 'Georgia, serif', fontSize: 11 }}>
              {snap.bossHp} / {snap.bossMaxHp}
            </span>
          </div>
          <div className="boss-bar-track">
            <span
              style={{
                width: `${Math.max(0, Math.min(100, (snap.bossHp / snap.bossMaxHp) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Toasts */}
      {toasts.length > 0 && (
        <div className="toast-stack" style={snap.bossName ? { top: 150 } : undefined}>
          {toasts.map((t) => (
            <div key={t.id} className="game-toast">
              <Sparkles size={14} />
              <span>
                {t.title}
                {t.subtitle ? ` — ${t.subtitle}` : ''}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Subtle Phase Banner */}
      {snap.bannerMessage && <div className="phase-banner">{snap.bannerMessage}</div>}

      {/* Bottom-Left Signature Hero Portrait + Arched Spell Buttons + Health Bars */}
      <div className="hero-hud">
        <div className={`portrait-frame ${snap.heroDead ? 'is-ko' : ''}`}>
          <img src={wizardPortraitUrl} alt="Your mounted wizard" />
          <span className="portrait-notch" />
          {snap.heroDead && <span className="portrait-ko-label">REVIVING</span>}
        </div>

        <div className="hero-commands-row">
          {visibleSpells.map((sp) => {
            const onCd = sp.cooldown > 0.05;
            return (
              <div key={sp.id} className="hero-command">
                <button
                  type="button"
                  disabled={onCd || snap.heroDead}
                  onClick={() => onCastSpell(sp.id)}
                  title={`${sp.name} (${sp.hotkey}) — ${sp.desc}`}
                  style={{ color: sp.color }}
                >
                  <SpellGlyph id={sp.id} size={20} />
                  <kbd>{sp.hotkey}</kbd>
                </button>
                {onCd && (
                  <span className="ability-cooldown">{Math.ceil(sp.cooldown)}s</span>
                )}
              </div>
            );
          })}

          {/* Blink Dash */}
          <div className="hero-command">
            <button
              type="button"
              disabled={snap.dashCooldown > 0.05 || snap.heroDead}
              onClick={onDash}
              title="Blink Dash (Shift) — burst forward on your steed"
              style={{ color: '#e4d6b4' }}
            >
              <Zap size={19} strokeWidth={1.65} />
              <kbd>SHF</kbd>
            </button>
            {snap.dashCooldown > 0.05 && (
              <span className="ability-cooldown">{Math.ceil(snap.dashCooldown)}s</span>
            )}
          </div>

          {/* Rally Knights (shown once Barracks built) */}
          {snap.soldiersMax > 0 && (
            <div className="hero-command">
              <button
                type="button"
                className={snap.rallyFollowing ? 'is-active' : ''}
                onClick={onToggleRally}
                title={
                  snap.rallyFollowing
                    ? 'Knights following you — press R to station them here'
                    : 'Rally knights to follow your steed (R)'
                }
                style={{ color: '#f0cf88' }}
              >
                <Flag size={18} strokeWidth={1.7} />
                <kbd>R</kbd>
              </button>
            </div>
          )}
        </div>

        <div className="health-stack">
          <div>
            <div className="health-caption">
              <span>
                <Heart size={11} color="#8bc7b8" /> WIZARD
              </span>
              <strong>
                {snap.heroDead ? 'KO' : `${snap.heroHp} / ${snap.heroMaxHp}`}
              </strong>
            </div>
            <div className="health-track is-hero">
              <span style={{ width: `${snap.heroDead ? 0 : heroPct}%` }} />
            </div>
          </div>

          <div>
            <div className="health-caption">
              <span>
                <Shield size={12} color="#e2a596" /> THE KEEP
              </span>
              <strong>
                {Math.ceil(snap.castleHp)} / {snap.castleMaxHp}
              </strong>
            </div>
            <div className="health-track">
              <span style={{ width: `${castlePct}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Center Build Dock (Day & Dawn) or Wave Callout (Night) */}
      {(snap.phase === 'day' || snap.phase === 'dawn') && (
        <div className="day-controls">
          {snap.buildMode && (
            <div className="placement-note">
              PLACE {BUILDING_DEFS[snap.buildMode].name.toUpperCase()} ON CLEAR GROUND{' '}
              <span>RIGHT-CLICK OR ESC TO CANCEL</span>
            </div>
          )}

          <div className="call-night-row">
            {snap.draftReady && (
              <button
                type="button"
                className="call-night is-draft"
                onClick={onOpenDraft}
              >
                <Sparkles size={16} />
                <span>Dawn blessing</span>
                <span className="shortcut">G</span>
              </button>
            )}

            {snap.phase === 'day' && (
              <button
                type="button"
                className="call-night"
                onClick={onStartNight}
                title="Summon the night wave early for bonus gold"
              >
                <Moon size={15} fill="currentColor" />
                <span>Call the night</span>
                {snap.earlyNightBonus > 0 && (
                  <span className="bonus-pill">+{snap.earlyNightBonus}g</span>
                )}
                <span className="shortcut">SPACE</span>
              </button>
            )}
          </div>

          <div className="build-dock">
            <span className="dock-label">
              <Hammer size={12} /> BUILD
            </span>
            {BUILDABLE_TYPES.map((type) => {
              const def = BUILDING_DEFS[type];
              const canAfford =
                snap.resources.wood >= def.cost.wood &&
                snap.resources.stone >= def.cost.stone &&
                snap.resources.gold >= def.cost.gold;
              const active = snap.buildMode === type;
              return (
                <button
                  key={type}
                  type="button"
                  className={`build-item ${active ? 'active' : ''} ${!canAfford ? 'cannot-afford' : ''}`}
                  onClick={() => onSetBuildMode(active ? null : type)}
                  aria-pressed={active}
                  title={`${def.name} (${def.hotkey}): ${def.shortDesc} — Cost: ${def.cost.wood}W ${def.cost.stone}S ${def.cost.gold}G`}
                >
                  <span className="build-hotkey">{def.hotkey}</span>
                  <BuildGlyph type={type} />
                  <span className="build-name">{SHORT_NAMES[type]}</span>
                  <small className="build-cost">
                    {def.cost.wood > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        {def.cost.wood}
                        <WoodIcon size={8} />
                      </span>
                    )}
                    {def.cost.stone > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        {def.cost.stone}
                        <StoneIcon size={8} />
                      </span>
                    )}
                    {def.cost.gold > 0 && (
                      <span className="inline-flex items-center gap-0.5">
                        {def.cost.gold}
                        <GoldIcon size={8} />
                      </span>
                    )}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isNight && (
        <div className="wave-callout">
          <Swords size={17} />
          WAVE {snap.night}
          {snap.waveTitle ? ` — ${snap.waveTitle.toUpperCase()}` : ''}
          <span>
            {snap.enemiesRemaining} / {snap.enemiesTotal}
          </span>
        </div>
      )}

      {/* Bottom-Right Live Ornate Circular Bronze Realm Minimap */}
      <RealmMiniMap snap={snap} />
    </div>
  );
};
