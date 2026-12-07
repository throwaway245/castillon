import type { SaveProfile } from './types';

const STORAGE_KEY = 'castillon_clone_save_v1';

export function xpRequiredForLevel(level: number): number {
  return Math.round(140 + (level - 1) * 95 + Math.pow(level - 1, 1.45) * 30);
}

export function getTotalStars(profile: SaveProfile): number {
  return Object.values(profile.levelStars).reduce((sum, s) => sum + s, 0);
}

export function createDefaultProfile(): SaveProfile {
  return {
    xp: 0,
    level: 1,
    skillPoints: 2, // Give 2 starter skill points so players can customize their Wizard right away!
    stats: {
      vitality: 1,
      dexterity: 1,
      intelligence: 1,
      wisdom: 1,
    },
    loadout: {
      mount: 'horse',
      hat: 'cobalt',
      cloak: 'sapphire',
      wand: 'spark',
    },
    levelStars: {},
    levelBestScore: {},
    endlessBestNight: 0,
    achievements: [],
    challenges: [],
    discoveredRecipes: ['watchtower'],
    totalKills: 0,
    muted: false,
    volume: 0.55,
  };
}

export function loadProfile(): SaveProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<SaveProfile>;
    const def = createDefaultProfile();
    return {
      ...def,
      ...parsed,
      stats: { ...def.stats, ...(parsed.stats ?? {}) },
      loadout: { ...def.loadout, ...(parsed.loadout ?? {}) },
      levelStars: { ...(parsed.levelStars ?? {}) },
      levelBestScore: { ...(parsed.levelBestScore ?? {}) },
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      challenges: Array.isArray(parsed.challenges) ? parsed.challenges : [],
      discoveredRecipes: Array.isArray(parsed.discoveredRecipes)
        ? Array.from(new Set(['watchtower', ...parsed.discoveredRecipes]))
        : ['watchtower'],
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: SaveProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function addXpToProfile(
  profile: SaveProfile,
  gainedXp: number
): { profile: SaveProfile; leveledUp: boolean; levelsGained: number } {
  let xp = profile.xp + Math.max(0, Math.round(gainedXp));
  let level = profile.level;
  let skillPoints = profile.skillPoints;
  let levelsGained = 0;

  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    skillPoints += 2;
    levelsGained += 1;
  }

  return {
    profile: { ...profile, xp, level, skillPoints },
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}
