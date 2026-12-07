import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Castle,
  CircleHelp,
  Coins,
  Cog,
  Hammer,
  Heart,
  Home,
  Moon,
  Mountain,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Swords,
  TreePine,
  UsersRound,
  WandSparkles,
  Wheat,
  X,
} from 'lucide-react';
import { BUILD_INFO, GameWorld, RUNE_INFO, type BuildType, type GameSnapshot, type RuneType } from './game/GameWorld';

const runeOrder: RuneType[] = ['holy', 'arcane', 'necrotic', 'engineering'];
const buildOrder: BuildType[] = ['tower', 'wall', 'house', 'farm'];

function RuneGlyph({ type, size = 18 }: { type: RuneType; size?: number }) {
  if (type === 'holy') return <Sun size={size} strokeWidth={2.3} />;
  if (type === 'arcane') return <Orbit size={size} strokeWidth={2.2} />;
  if (type === 'necrotic') return <Skull size={size} strokeWidth={2.1} />;
  return <Cog size={size} strokeWidth={2.2} />;
}

function BuildGlyph({ type, size = 25 }: { type: BuildType; size?: number }) {
  if (type === 'tower') return <Castle size={size} strokeWidth={1.65} />;
  if (type === 'wall') return <Shield size={size} strokeWidth={1.65} />;
  if (type === 'house') return <Home size={size} strokeWidth={1.65} />;
  return <Wheat size={size} strokeWidth={1.65} />;
}

function formatTime(seconds: number) {
  const value = Math.ceil(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}

function MiniMap({ snapshot }: { snapshot: GameSnapshot }) {
  const mapX = (x: number) => 109 + x * 5.4;
  const mapY = (z: number) => 110 + z * 6.1;
  return (
    <div className="minimap-shell" aria-label="Realm map">
      <div className="map-heading">THE REALM <span>DAY {String(snapshot.day).padStart(2, '0')}</span></div>
      <svg className="minimap-svg" viewBox="0 0 220 220" role="img" aria-label="Map showing your castle, towers, wizard and enemies">
        <defs>
          <clipPath id="map-clip"><circle cx="110" cy="110" r="87" /></clipPath>
          <radialGradient id="map-shade"><stop stopColor="#6c806c" /><stop offset="1" stopColor="#344c48" /></radialGradient>
        </defs>
        <circle cx="110" cy="110" r="107" fill="#342d2b" stroke="#9d906e" strokeWidth="2" />
        <circle cx="110" cy="110" r="94" fill="#c7c29c" stroke="#514c3c" strokeWidth="3" />
        <g clipPath="url(#map-clip)">
          <circle cx="110" cy="110" r="87" fill="url(#map-shade)" />
          <path d="M 2 59 Q 42 15 92 42 Q 124 19 163 41 L 227 19 L 229 215 L 0 223 Z" fill="#8c9270" opacity=".82" />
          <path d="M 5 59 Q 33 43 45 68 L 50 104 Q 29 132 5 123 Z M 155 21 Q 186 34 197 73 L 221 89 L 218 0 Z M 11 190 Q 43 154 73 181 L 96 229 L 0 229 Z" fill="#354f4b" opacity=".9" />
          <path d="M 78 55 C 77 72 85 88 99 103 S 124 110 135 125" fill="none" stroke="#d5c49a" strokeWidth="7" opacity=".75" strokeLinecap="round" />
          <path d="M 78 55 C 77 72 85 88 99 103 S 124 110 135 125" fill="none" stroke="#987c60" strokeWidth="1" opacity=".7" strokeLinecap="round" />
          <path d="M 35 42 l 6 -7 6 8 -4 9 Z M 54 35 l 7 -8 7 10 -6 7 Z M 63 51 l 6 -8 7 10 -6 8 Z M 179 58 l 8 -11 8 12 -6 9 Z M 180 82 l 7 -9 8 9 -6 8 Z M 41 171 l 8 -10 8 11 -7 9 Z M 59 186 l 7 -10 9 10 -7 8 Z" fill="#3e6557" stroke="#29443e" strokeWidth="1" />
          <path d="M 125 118 l 10 -8 10 8 0 16 -20 0 Z" fill="#c9bd9d" stroke="#453b35" strokeWidth="2" />
          <path d="M 123 119 l 12 -11 13 11 Z" fill="#667e9a" stroke="#453b35" strokeWidth="2" />
          {snapshot.towers.map((tower, index) => <circle key={`tower-${index}`} cx={mapX(tower.x)} cy={mapY(tower.z)} r="3.2" fill="#a9dce7" stroke="#243f48" strokeWidth="1" />)}
          {snapshot.enemies.map((enemy, index) => <circle key={`enemy-${index}`} cx={mapX(enemy.x)} cy={mapY(enemy.z)} r="2.7" fill="#de746f" stroke="#5f3337" strokeWidth="1" />)}
          <circle cx={mapX(snapshot.player.x)} cy={mapY(snapshot.player.z)} r="5" fill="#e2d9b9" stroke="#476f96" strokeWidth="2" />
        </g>
        <circle cx="110" cy="110" r="87" fill="none" stroke="#e6dbb4" strokeWidth="5" />
        <path d="M 17 92 A 96 96 0 0 1 32 58" fill="none" stroke="#89b5c8" strokeWidth="10" strokeLinecap="round" />
        <path d="M 16 97 l -10 -7 13 -7 8 7 Z" fill="#c4e0dd" stroke="#485d60" strokeWidth="2" />
        <path d="M 110 18 l -5 -8 h 10 Z" fill="#efe3b5" />
      </svg>
      <span className="map-decoration map-decoration-one">1</span>
      <span className="map-decoration map-decoration-two">2</span>
      <span className="map-decoration map-decoration-three">3</span>
    </div>
  );
}

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<GameWorld | null>(null);
  const autoStartRef = useRef(false);
  const helpPausedRef = useRef(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [gameKey, setGameKey] = useState(0);
  const [snapshot, setSnapshot] = useState<GameSnapshot | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);

  useEffect(() => {
    if (!stageRef.current) return;
    const world = new GameWorld(stageRef.current, setSnapshot, (text) => {
      setToast({ text, id: Date.now() });
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setToast(null), 3400);
    });
    worldRef.current = world;
    if (autoStartRef.current) world.start();
    return () => {
      world.destroy();
      worldRef.current = null;
    };
  }, [gameKey]);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  const phase = snapshot?.phase ?? 'menu';
  const isNight = phase === 'night' || (phase === 'paused' && snapshot?.waveTotal !== 0 && snapshot?.waveLeft !== 0);

  function openHelp() {
    if (phase === 'day' || phase === 'night') {
      worldRef.current?.togglePause();
      helpPausedRef.current = true;
    } else helpPausedRef.current = false;
    setShowHelp(true);
  }

  function closeHelp() {
    setShowHelp(false);
    if (helpPausedRef.current) {
      worldRef.current?.togglePause();
      helpPausedRef.current = false;
    }
  }

  function restart() {
    autoStartRef.current = true;
    setShowHelp(false);
    setToast(null);
    setSnapshot(null);
    setGameKey((current) => current + 1);
  }

  return (
    <main className={`game-shell ${isNight ? 'is-night' : ''}`}>
      <div className="game-stage" ref={stageRef} aria-label="Interactive Castillon fantasy strategy game world" />
      <div className="world-vignette" aria-hidden="true" />
      <div className="night-wash" aria-hidden="true" />

      {phase === 'menu' && (
        <div className="menu-screen">
          <div className="menu-shade" />
          <header className="menu-header">
            <div className="menu-header-mark"><span className="crest-small"><Castle size={17} strokeWidth={1.5} /></span><span className="menu-header-caption">AN ORIGINAL BROWSER ADVENTURE</span></div>
            <button type="button" className="menu-header-link" onClick={openHelp}>HOW TO PLAY <ArrowUpRight size={15} /></button>
          </header>
          <div className="menu-content">
            <div className="menu-kicker"><span className="kicker-line" /> A LITTLE REALM. A LONG NIGHT.</div>
            <h1 className="game-title">Castillon<span className="title-spark"><Sparkles size={19} strokeWidth={1.2} /></span></h1>
            <div className="title-rule"><span /></div>
            <p className="menu-description">Build a kingdom by day.<br />Defend it with magic by night.</p>
            <div className="menu-actions">
              <button type="button" className="primary-cta" onClick={() => worldRef.current?.start()}><span>Begin your reign</span><ArrowRight size={20} strokeWidth={1.7} /></button>
              <button type="button" className="text-cta" onClick={openHelp}>How to play <ArrowUpRight size={17} /></button>
            </div>
          </div>
          <div className="menu-footer"><span>BUILD</span><i /> <span>DEFEND</span><i /> <span>SURVIVE</span></div>
        </div>
      )}

      {snapshot && phase !== 'menu' && (
        <div className="hud-layer">
          <div className="hud-brand"><span className="hud-brand-name">CASTILLON</span><span className="hud-brand-sub">A KINGDOM WORTH DEFENDING</span></div>

          <div className="top-hud" aria-label="Resources and runes">
            <div className="top-hud-section rune-hud">
              {runeOrder.map((rune) => (
                <div key={rune} className={`rune-counter rune-${rune}`} title={`${RUNE_INFO[rune].name} runes: ${snapshot.runes[rune]}`}>
                  <span className="rune-orb"><RuneGlyph type={rune} size={20} /></span><small>{snapshot.runes[rune]}</small>
                </div>
              ))}
            </div>
            <div className={`day-medallion ${isNight ? 'medallion-night' : ''}`} title={`Day ${snapshot.day}`}>
              {isNight ? <Moon size={23} strokeWidth={1.8} /> : <Sun size={24} strokeWidth={1.8} />}
              <span>{String(snapshot.day).padStart(2, '0')}</span>
            </div>
            <div className="top-hud-section resource-hud">
              <div className="resource-counter resource-gold" title="Gold"><Coins size={21} strokeWidth={2} /><span>{snapshot.gold}</span></div>
              <div className="resource-counter" title="Wood"><TreePine size={20} strokeWidth={2} /><span>{snapshot.wood}</span></div>
              <div className="resource-counter" title="Stone"><Mountain size={20} strokeWidth={2} /><span>{snapshot.stone}</span></div>
              <div className="resource-counter resource-food" title="Food"><Wheat size={20} strokeWidth={2} /><span>{snapshot.food}</span></div>
              <div className="resource-counter resource-people" title="Villagers"><UsersRound size={20} strokeWidth={2} /><span>{snapshot.population}<b>/</b>{snapshot.maxPopulation}</span></div>
            </div>
          </div>

          <div className="phase-readout">
            <div className="phase-name">{isNight ? <Moon size={16} /> : <Sun size={16} />} <span>{isNight ? `NIGHT ${snapshot.day}` : `DAY ${snapshot.day}`}</span></div>
            <div className="phase-subtitle">{isNight ? `${snapshot.waveLeft} INVADERS REMAIN` : `${formatTime(snapshot.timeLeft)} UNTIL NIGHTFALL`}</div>
            <div className="phase-track"><span style={{ width: `${isNight ? snapshot.waveTotal ? (1 - snapshot.waveLeft / snapshot.waveTotal) * 100 : 0 : (1 - snapshot.timeLeft / 85) * 100}%` }} /></div>
          </div>

          <div className="top-actions">
            <button type="button" title="How to play" aria-label="How to play" onClick={openHelp}><CircleHelp size={19} /></button>
            <button type="button" title="Pause game" aria-label="Pause game" onClick={() => worldRef.current?.togglePause()}><Pause size={18} fill="currentColor" /></button>
          </div>

          {phase === 'day' && <div className="game-hint"><span className="hint-diamond" /> CLICK TREES OR ROCKS TO GATHER <span className="hint-separator">/</span> CLICK OPEN GROUND TO MOVE</div>}
          {phase === 'night' && <div className="game-hint night-hint"><span className="hint-diamond" /> DEFEND THE KEEP <span className="hint-separator">/</span> CAST SPELLS TO TURN THE TIDE</div>}

          <div className="hero-hud">
            <div className="portrait-frame"><img src="/images/wizard-portrait.jpg" alt="Your wizard" /><span className="portrait-notch" /></div>
            <div className="hero-command command-spell">
              <button type="button" title="Arcane burst (1)" aria-label="Cast arcane burst" disabled={phase !== 'night' || snapshot.spellCooldown > 0} onClick={() => worldRef.current?.castSpell()}><WandSparkles size={26} strokeWidth={1.55} /><kbd>1</kbd></button>
              {snapshot.spellCooldown > 0 && <span className="ability-cooldown">{Math.ceil(snapshot.spellCooldown)}s</span>}
            </div>
            <div className="hero-command command-heal">
              <button type="button" title="Mend the keep (2)" aria-label="Heal the castle" disabled={snapshot.healCooldown > 0 || snapshot.castleHp >= snapshot.castleMaxHp || !['day', 'night'].includes(phase)} onClick={() => worldRef.current?.healCastle()}><Heart size={25} strokeWidth={1.55} /><kbd>2</kbd></button>
              {snapshot.healCooldown > 0 && <span className="ability-cooldown">{Math.ceil(snapshot.healCooldown)}s</span>}
            </div>
            <div className="health-panel"><div className="health-caption"><span><Shield size={13} /> THE KEEP</span><strong>{Math.ceil(snapshot.castleHp)} / {snapshot.castleMaxHp}</strong></div><div className="health-track"><span style={{ width: `${(snapshot.castleHp / snapshot.castleMaxHp) * 100}%` }} /></div></div>
          </div>

          {phase === 'day' && (
            <div className="day-controls">
              <button className="call-night" type="button" onClick={() => worldRef.current?.beginNight()}><Moon size={17} fill="currentColor" /><span>Call the night</span><span className="shortcut">SPACE</span></button>
              <div className="build-dock">
                <span className="dock-label"><Hammer size={14} /> BUILD</span>
                {buildOrder.map((type) => {
                  const info = BUILD_INFO[type];
                  const canAfford = snapshot.wood >= info.wood && snapshot.stone >= info.stone && snapshot.food >= info.food;
                  return <button className={`build-item ${snapshot.selectedBuild === type ? 'active' : ''} ${!canAfford ? 'cannot-afford' : ''}`} type="button" key={type} onClick={() => worldRef.current?.selectBuild(type)} title={`${info.name}: ${info.description} Cost ${info.wood} wood, ${info.stone} stone${info.food ? `, ${info.food} food` : ''}`} aria-pressed={snapshot.selectedBuild === type}>
                    <BuildGlyph type={type} /><span>{info.name}</span><small>{info.wood}<TreePine size={10} /> {info.stone}<Mountain size={10} /></small>
                  </button>;
                })}
              </div>
              {snapshot.selectedBuild && <div className="placement-note">PLACE {BUILD_INFO[snapshot.selectedBuild].name.toUpperCase()} ON CLEAR GROUND <span>ESC TO CANCEL</span></div>}
            </div>
          )}

          {phase === 'night' && <div className="wave-callout"><Swords size={18} /> WAVE {snapshot.day} <span>{snapshot.waveLeft} / {snapshot.waveTotal}</span></div>}

          <MiniMap snapshot={snapshot} />

          {snapshot.selectedTower && (phase === 'day' || phase === 'night') && (
            <aside className="rune-panel" aria-label="Tower rune sockets">
              <button type="button" className="panel-close" aria-label="Close tower menu" onClick={() => worldRef.current?.selectTower(null)}><X size={18} /></button>
              <div className="panel-eyebrow">DEFENSE / TOWER {String(snapshot.selectedTower.id).padStart(2, '0')}</div>
              <h2>Tower Sockets</h2>
              <p>Combine schools of magic to shape your defenses.</p>
              <div className="socket-row">
                {[0, 1, 2].map((slot) => {
                  const rune = snapshot.selectedTower!.runes[slot];
                  return <div key={slot} className={`socket ${rune ? `socket-${rune}` : 'empty'}`} title={rune ? `${RUNE_INFO[rune].name} rune` : 'Empty socket'}>{rune ? <RuneGlyph type={rune} size={22} /> : <span>+</span>}<small>{['I', 'II', 'III'][slot]}</small></div>;
                })}
              </div>
              <div className="tower-stat-line"><span><Swords size={15} /> DAMAGE <b>{snapshot.selectedTower.damage}</b></span><span><Orbit size={15} /> RANGE <b>{snapshot.selectedTower.range.toFixed(1)}</b></span></div>
              <div className="panel-divider" />
              <div className="rune-list-heading">RUNE INVENTORY <span>{snapshot.selectedTower.runes.length} / 3 SLOTS</span></div>
              <div className="rune-list">
                {runeOrder.map((rune) => <button type="button" key={rune} className={`rune-choice rune-${rune}`} disabled={snapshot.runes[rune] === 0 || snapshot.selectedTower!.runes.length >= 3} onClick={() => worldRef.current?.socketRune(rune)}>
                  <span className="rune-choice-icon"><RuneGlyph type={rune} size={21} /></span><span className="rune-choice-copy"><strong>{RUNE_INFO[rune].name}</strong><small>{RUNE_INFO[rune].description}</small></span><em>{snapshot.runes[rune]}</em>
                </button>)}
              </div>
            </aside>
          )}
        </div>
      )}

      {toast && phase !== 'menu' && !['draft', 'victory', 'defeat'].includes(phase) && <div key={toast.id} className="game-toast"><Sparkles size={14} /> {toast.text}</div>}

      {phase === 'draft' && (
        <div className="overlay-screen draft-screen">
          <div className="overlay-content wide-overlay">
            <div className="overlay-kicker"><Sun size={17} /> A NEW DAWN</div>
            <h2>Your kingdom endures.</h2>
            <p>The night has passed. Choose a blessing before the next day begins.</p>
            <div className="draft-options">
              <button type="button" onClick={() => worldRef.current?.chooseDraft('might')}><span className="draft-icon"><Swords size={29} /></span><small>THE FORGE</small><strong>Stronger towers</strong><span>All towers gain +8 damage.</span><i>CHOOSE BLESSING <ArrowRight size={15} /></i></button>
              <button type="button" onClick={() => worldRef.current?.chooseDraft('harvest')}><span className="draft-icon"><Wheat size={30} /></span><small>THE HARVEST</small><strong>Abundant stores</strong><span>Gain wood, stone, and food.</span><i>CHOOSE BLESSING <ArrowRight size={15} /></i></button>
              <button type="button" onClick={() => worldRef.current?.chooseDraft('ward')}><span className="draft-icon"><Shield size={29} /></span><small>THE WARD</small><strong>Ancient protection</strong><span>Heal and strengthen your keep.</span><i>CHOOSE BLESSING <ArrowRight size={15} /></i></button>
            </div>
          </div>
        </div>
      )}

      {(phase === 'victory' || phase === 'defeat') && (
        <div className="overlay-screen result-screen">
          <div className="overlay-content result-content">
            <div className="overlay-kicker">{phase === 'victory' ? <Sparkles size={17} /> : <Skull size={17} />} {phase === 'victory' ? 'THE KINGDOM STANDS' : 'THE KEEP HAS FALLEN'}</div>
            <h2>{phase === 'victory' ? 'Dawn belongs to you.' : 'The night was too long.'}</h2>
            <p>{phase === 'victory' ? 'Three nights survived. Your little kingdom has become a legend.' : 'Every castle is built again, stone by stone. Try a new strategy.'}</p>
            <div className="result-actions">
              {phase === 'victory' && <button type="button" className="primary-cta" onClick={() => worldRef.current?.continueEndless()}>Continue to endless <ArrowRight size={19} /></button>}
              <button type="button" className={phase === 'defeat' ? 'primary-cta' : 'text-cta'} onClick={restart}><RotateCcw size={18} /> Begin again</button>
            </div>
          </div>
        </div>
      )}

      {phase === 'paused' && !showHelp && (
        <div className="overlay-screen pause-screen">
          <div className="overlay-content pause-content"><div className="overlay-kicker"><Pause size={16} /> THE REALM RESTS</div><h2>Paused</h2><p>The night can wait a moment.</p><div className="pause-actions"><button type="button" className="primary-cta" onClick={() => worldRef.current?.togglePause()}><Play size={18} fill="currentColor" /> Resume game</button><button type="button" className="text-cta" onClick={openHelp}><BookOpen size={18} /> How to play</button><button type="button" className="text-cta" onClick={restart}><RotateCcw size={17} /> Start over</button></div></div>
        </div>
      )}

      {showHelp && (
        <div className="overlay-screen help-screen" role="dialog" aria-modal="true" aria-label="How to play Castillon">
          <div className="overlay-content help-content">
            <button type="button" className="help-close" aria-label="Close instructions" onClick={closeHelp}><X size={21} /></button>
            <div className="overlay-kicker"><BookOpen size={17} /> THE WIZARD'S GUIDE</div>
            <h2>Build by day.<br />Survive the night.</h2>
            <div className="guide-steps">
              <div><span className="guide-number">01</span><div><h3>Gather & grow</h3><p>Click trees, rocks, and glowing crystals for resources. Build towers, walls, cottages, and farms on open ground.</p></div></div>
              <div><span className="guide-number">02</span><div><h3>Shape your magic</h3><p>Click a tower to socket Holy, Arcane, Necrotic, or Engineering runes. Each gives your defenses a different strength.</p></div></div>
              <div><span className="guide-number">03</span><div><h3>Defend the keep</h3><p>Call the night when you are ready. Towers fire automatically. Use your wizard's arcane burst and healing magic to survive.</p></div></div>
            </div>
            <div className="guide-controls"><span><kbd>CLICK</kbd> MOVE / GATHER</span><span><kbd>W A S D</kbd> MOVE</span><span><kbd>1 / 2</kbd> SPELLS</span><span><kbd>SPACE</kbd> NIGHT</span></div>
            <button type="button" className="primary-cta guide-cta" onClick={() => { closeHelp(); if (phase === 'menu') worldRef.current?.start(); }}>{phase === 'menu' ? 'Begin your reign' : 'Back to the realm'} <ArrowRight size={19} /></button>
          </div>
        </div>
      )}
    </main>
  );
}