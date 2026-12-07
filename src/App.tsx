import { useCallback, useEffect, useRef, useState } from 'react';
import { DraftModal } from './components/DraftModal';
import { EndModal } from './components/EndModal';
import { GameHUD } from './components/GameHUD';
import { MenuOverlays } from './components/MenuOverlays';
import { TowerModal } from './components/TowerModal';
import { sound } from './game/audio';
import { LEVELS, createDefaultBuffs } from './game/data';
import { GameEngine } from './game/engine';
import { loadProfile, saveProfile } from './game/storage';
import type {
  FloatingToast,
  HudSnapshot,
  SaveProfile,
  ScreenOverlay,
  WizardStats,
} from './game/types';

export function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [profile, setProfile] = useState<SaveProfile>(() => loadProfile());
  const [overlay, setOverlay] = useState<ScreenOverlay>('title');
  const [selectedLevelId, setSelectedLevelId] = useState<string>(LEVELS[0].id);
  const [selectedModifiers, setSelectedModifiers] = useState<string[]>([]);
  const [menuNightPreview, setMenuNightPreview] = useState<boolean>(false);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [toasts, setToasts] = useState<FloatingToast[]>([]);
  const [webglError, setWebglError] = useState<string | null>(null);

  const pushToast = useCallback((toast: FloatingToast) => {
    setToasts((prev) => [...prev.slice(-2), toast]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== toast.id));
    }, 3900);
  }, []);

  // Boot the persistent live 3D storybook diorama engine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    try {
      const eng = new GameEngine(el, loadProfile(), {
        onSnapshot: (s) => setSnap(s),
        onProfileChange: (p) => setProfile(p),
        onToast: (t) => pushToast(t),
      });
      engineRef.current = eng;
      return () => {
        eng.dispose();
        engineRef.current = null;
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Unable to initialize 3D WebGL context.'
      );
    }
  }, [pushToast]);

  // Keep engine synced with loadout turntable camera & pause state
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.setLoadoutFocus(overlay === 'loadout');
    const inActivePlay = snap !== null && snap.phase !== 'menu';
    if (inActivePlay) {
      eng.setPaused(overlay === 'pause' || overlay === 'codex' || overlay === 'help');
    }
  }, [overlay, snap?.phase]);

  // Global ESC toggle for Pause when inside active match with no modal open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.repeat) return;
      if (!snap || snap.phase === 'menu' || snap.phase === 'victory' || snap.phase === 'defeat') {
        if (overlay !== 'title' && overlay !== 'none') {
          setOverlay('title');
        }
        return;
      }
      if (overlay === 'pause' || overlay === 'codex' || overlay === 'help') {
        setOverlay('none');
      } else if (!snap.buildMode && !snap.selectedBuilding && !snap.draftOpen) {
        setOverlay('pause');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay, snap]);

  const commitProfile = useCallback((updater: (p: SaveProfile) => SaveProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      saveProfile(next);
      engineRef.current?.updateProfile(next);
      return next;
    });
  }, []);

  const handlePlayLevel = useCallback((levelId: string, modifiers: string[]) => {
    setSelectedLevelId(levelId);
    setOverlay('none');
    engineRef.current?.startLevel(levelId, modifiers);
  }, []);

  const handleToggleModifier = useCallback((id: string) => {
    sound.unlock();
    sound.click();
    setSelectedModifiers((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleSpendStat = useCallback(
    (stat: keyof WizardStats) => {
      sound.unlock();
      sound.socketRune();
      commitProfile((p) => {
        if (p.skillPoints <= 0) return p;
        const ach =
          p.level >= 2 && !p.achievements.includes('fledgling_wizard')
            ? [...p.achievements, 'fledgling_wizard']
            : p.achievements;
        return {
          ...p,
          skillPoints: p.skillPoints - 1,
          stats: { ...p.stats, [stat]: p.stats[stat] + 1 },
          achievements: ach,
        };
      });
    },
    [commitProfile]
  );

  const handleResetStats = useCallback(() => {
    sound.unlock();
    sound.click();
    commitProfile((p) => {
      const spent =
        p.stats.vitality -
        1 +
        (p.stats.dexterity - 1) +
        (p.stats.intelligence - 1) +
        (p.stats.wisdom - 1);
      return {
        ...p,
        skillPoints: p.skillPoints + spent,
        stats: { vitality: 1, dexterity: 1, intelligence: 1, wisdom: 1 },
      };
    });
  }, [commitProfile]);

  const handleExitToMenu = useCallback(() => {
    engineRef.current?.returnToMenu();
    setOverlay('title');
  }, []);

  const inGame = Boolean(snap && snap.phase !== 'menu');
  const isNightShell =
    (snap?.phase === 'menu' && menuNightPreview) ||
    snap?.phase === 'night' ||
    snap?.phase === 'dusk';

  const hideHudOverlay =
    overlay !== 'none' ||
    Boolean(snap?.draftOpen) ||
    snap?.phase === 'victory' ||
    snap?.phase === 'defeat';

  const currentLvlIdx = LEVELS.findIndex((l) => l.id === selectedLevelId);
  const nextLevel =
    currentLvlIdx >= 0 && currentLvlIdx < LEVELS.length - 1
      ? LEVELS[currentLvlIdx + 1]
      : null;

  return (
    <main className={`game-shell ${isNightShell ? 'is-night' : ''}`}>
      {/* Live Full-Viewport 3D Storybook Watercolor Diorama Canvas */}
      <div
        ref={mountRef}
        className={`game-stage ${snap?.buildMode ? 'is-building' : ''}`}
        aria-label="Interactive Castillon fantasy castle defense world"
      />

      {/* Painterly atmosphere vignette & soft moonlit night multiply wash */}
      <div className="world-vignette" aria-hidden="true" />
      <div className="night-wash" aria-hidden="true" />

      {webglError && (
        <div className="overlay-screen">
          <div className="overlay-content">
            <div className="overlay-kicker">GRAPHICS NOTICE</div>
            <h2>WebGL Required</h2>
            <p className="overlay-subtitle">{webglError}</p>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD (/art-style bronze & parchment styling) */}
      {snap && (
        <GameHUD
          snap={snap}
          muted={profile.muted}
          hideHudOverlay={hideHudOverlay}
          toasts={toasts}
          onSetBuildMode={(t) => engineRef.current?.setBuildMode(t)}
          onStartNight={() => engineRef.current?.startNightEarly()}
          onToggleDayPause={() => engineRef.current?.toggleDayTimerPaused()}
          onOpenDraft={() => engineRef.current?.openDraft()}
          onCastSpell={(id) => engineRef.current?.castSpell(id)}
          onToggleRally={() => engineRef.current?.toggleRally()}
          onDash={() => engineRef.current?.triggerDash()}
          onToggleSpeed={() =>
            engineRef.current?.setSpeed(snap.speedMult === 1 ? 2 : 1)
          }
          onRotateCam={() => engineRef.current?.rotateCamera(Math.PI / 4)}
          onToggleMute={() => {
            sound.unlock();
            commitProfile((p) => ({ ...p, muted: !p.muted }));
          }}
          onOpenCodex={() => {
            sound.click();
            setOverlay('codex');
          }}
          onOpenHelp={() => {
            sound.click();
            setOverlay('help');
          }}
          onOpenPause={() => {
            sound.click();
            setOverlay('pause');
          }}
        />
      )}

      {/* Slide-in Building / 3-Socket Elemental Rune Panel */}
      {snap &&
        snap.selectedBuilding &&
        !hideHudOverlay &&
        snap.phase !== 'menu' && (
          <TowerModal
            building={snap.selectedBuilding}
            resources={snap.resources}
            runes={snap.runes}
            buffs={engineRef.current?.getGlobalBuffs() ?? createDefaultBuffs()}
            onClose={() => engineRef.current?.deselectBuilding()}
            onSocketRune={(school) =>
              engineRef.current?.socketRuneOnSelected(school)
            }
            onRemoveRune={(idx) =>
              engineRef.current?.removeRuneFromSelected(idx)
            }
            onUpgrade={() => engineRef.current?.upgradeSelectedBuilding()}
            onRepair={() => engineRef.current?.repairSelectedBuilding()}
            onRecycle={() => engineRef.current?.recycleSelectedBuilding()}
          />
        )}

      {/* Dawn 3-Card Royal Blessing Draft Modal */}
      {snap && snap.draftOpen && snap.draftCards.length > 0 && (
        <DraftModal
          night={snap.night}
          cards={snap.draftCards}
          onPick={(cardId) => engineRef.current?.pickDraftCard(cardId)}
          onClose={() => engineRef.current?.closeDraft()}
        />
      )}

      {/* Title, Realms Atlas, Live 3D Loadout, Wizard Stats, Codex, Field Guide & Pause */}
      <MenuOverlays
        overlay={overlay}
        inGame={inGame}
        profile={profile}
        selectedLevelId={selectedLevelId}
        selectedModifiers={selectedModifiers}
        menuNightPreview={menuNightPreview}
        onToggleMenuNight={() => {
          sound.unlock();
          sound.click();
          setMenuNightPreview((prev) => {
            const next = !prev;
            engineRef.current?.setMenuNightPreview(next);
            return next;
          });
        }}
        onSetOverlay={(o) => {
          sound.unlock();
          sound.click();
          setOverlay(o);
        }}
        onSelectLevel={(id) => {
          sound.unlock();
          sound.click();
          setSelectedLevelId(id);
          engineRef.current?.previewMenuLevel(id);
        }}
        onToggleModifier={handleToggleModifier}
        onPlayLevel={handlePlayLevel}
        onUpdateLoadout={(patch) => {
          sound.unlock();
          sound.click();
          commitProfile((p) => ({
            ...p,
            loadout: { ...p.loadout, ...patch },
          }));
        }}
        onSpendStat={handleSpendStat}
        onResetStats={handleResetStats}
        onToggleMute={() => {
          sound.unlock();
          commitProfile((p) => ({ ...p, muted: !p.muted }));
        }}
        onChangeVolume={(v) => {
          sound.unlock();
          commitProfile((p) => ({ ...p, volume: v, muted: v <= 0.01 }));
        }}
        onUnstick={() => engineRef.current?.unstickHero()}
        onRestartLevel={() => handlePlayLevel(selectedLevelId, selectedModifiers)}
        onExitToMenu={handleExitToMenu}
      />

      {/* Victory / Defeat Chronicle Modal */}
      {snap &&
        (snap.phase === 'victory' || snap.phase === 'defeat') &&
        snap.endStats && (
          <EndModal
            stats={snap.endStats}
            hasNextLevel={Boolean(nextLevel)}
            onReplay={() => handlePlayLevel(selectedLevelId, selectedModifiers)}
            onNextLevel={() => {
              if (nextLevel) handlePlayLevel(nextLevel.id, selectedModifiers);
            }}
            onMenu={handleExitToMenu}
            onOpenStats={() => {
              engineRef.current?.returnToMenu();
              setOverlay('stats');
            }}
          />
        )}
    </main>
  );
}

export default App;
