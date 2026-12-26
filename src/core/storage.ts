import type { AppSettings, DifficultyConfig, DifficultyLevel, SaveState } from './types';
import { DEFAULT_PARENT_REWARDS } from './rewards';

export const STORAGE_KEY = 'littleLearnerArcade.v1';
const LEGACY_STORAGE_KEY = 'numberAdventureProgress';

export const DEFAULT_SETTINGS: AppSettings = {
  childName: 'Little Explorer',
  soundOn: true,
  voiceOn: true,
  voiceLang: 'en-IN',
  difficulty: 1,
  maxNumber: 10,
  questionsPerRound: 5,
};

export function createDefaultState(): SaveState {
  return {
    version: 1,
    totalStars: 0,
    starBalance: 0,
    bestStreak: 0,
    totalPlayed: 0,
    totalCorrect: 0,
    perGame: {},
    unlockedStickers: [],
    parentRewards: DEFAULT_PARENT_REWARDS.map((r) => ({ ...r })),
    claims: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function getDifficultyConfig(settings: Pick<AppSettings, 'difficulty' | 'maxNumber'>): DifficultyConfig {
  const labels: Record<DifficultyLevel, string> = {
    1: 'Starter (Ages 3–4)',
    2: 'Explorer (Ages 4–5)',
    3: 'Superstar (Ages 5–7)',
  };
  return {
    level: settings.difficulty,
    maxNumber: Math.max(5, Math.min(50, settings.maxNumber)),
    label: labels[settings.difficulty],
  };
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

/**
 * Safely normalizes arbitrary JSON data (from localStorage or backup import)
 * into a guaranteed valid SaveState.
 */
export function normalizeSaveState(raw: unknown): SaveState {
  const base = createDefaultState();
  if (!raw || typeof raw !== 'object') return base;

  const obj = raw as Record<string, unknown>;
  const settingsRaw =
    obj.settings && typeof obj.settings === 'object'
      ? (obj.settings as Record<string, unknown>)
      : {};

  const difficultyRaw = Number(settingsRaw.difficulty);
  const difficulty: DifficultyLevel =
    difficultyRaw === 2 ? 2 : difficultyRaw === 3 ? 3 : 1;

  const maxNumRaw = asNumber(settingsRaw.maxNumber, base.settings.maxNumber);
  const qprRaw = asNumber(settingsRaw.questionsPerRound, base.settings.questionsPerRound);

  const totalStars = asNumber(obj.totalStars, asNumber(obj.stars, 0));
  const starBalance = asNumber(obj.starBalance, totalStars);

  return {
    version: 1,
    totalStars,
    starBalance,
    bestStreak: asNumber(obj.bestStreak, asNumber(obj.best, 0)),
    totalPlayed: asNumber(obj.totalPlayed, asNumber(obj.played, 0)),
    totalCorrect: asNumber(obj.totalCorrect, totalStars),
    perGame:
      obj.perGame && typeof obj.perGame === 'object' && !Array.isArray(obj.perGame)
        ? (obj.perGame as SaveState['perGame'])
        : {},
    unlockedStickers: Array.isArray(obj.unlockedStickers)
      ? obj.unlockedStickers.filter((id): id is string => typeof id === 'string')
      : [],
    parentRewards:
      Array.isArray(obj.parentRewards) && obj.parentRewards.length > 0
        ? obj.parentRewards
            .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
            .map((r, i) => ({
              id: typeof r.id === 'string' && r.id ? r.id : `reward-${i}`,
              title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : 'Special Treat',
              emoji: typeof r.emoji === 'string' && r.emoji.trim() ? r.emoji.trim() : '🎁',
              cost: Math.max(1, Math.round(asNumber(r.cost, 10))),
              active: r.active !== false,
            }))
        : base.parentRewards,
    claims: Array.isArray(obj.claims)
      ? obj.claims
          .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
          .map((c, i) => ({
            id: typeof c.id === 'string' && c.id ? c.id : `claim-${i}`,
            rewardId: typeof c.rewardId === 'string' ? c.rewardId : '',
            title: typeof c.title === 'string' ? c.title : 'Reward',
            emoji: typeof c.emoji === 'string' ? c.emoji : '🎁',
            cost: Math.max(1, Math.round(asNumber(c.cost, 1))),
            claimedAt: typeof c.claimedAt === 'string' ? c.claimedAt : new Date().toISOString(),
            status: c.status === 'given' ? 'given' : 'pending',
          }))
      : [],
    settings: {
      childName:
        typeof settingsRaw.childName === 'string' && settingsRaw.childName.trim()
          ? settingsRaw.childName.trim().slice(0, 24)
          : base.settings.childName,
      soundOn: settingsRaw.soundOn !== false,
      voiceOn: settingsRaw.voiceOn !== false,
      voiceLang:
        typeof settingsRaw.voiceLang === 'string' && settingsRaw.voiceLang
          ? settingsRaw.voiceLang
          : base.settings.voiceLang,
      difficulty,
      maxNumber: Math.max(5, Math.min(50, Math.round(maxNumRaw))),
      questionsPerRound: [5, 10, 15].includes(qprRaw) ? qprRaw : base.settings.questionsPerRound,
    },
  };
}

export function loadState(): SaveState {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return createDefaultState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return normalizeSaveState(JSON.parse(raw));
    }
    // Seamless upgrade from the original single-file game!
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const migrated = normalizeSaveState(JSON.parse(legacyRaw));
      saveState(migrated);
      return migrated;
    }
  } catch {
    // Corrupted storage falls back cleanly.
  }
  return createDefaultState();
}

export function saveState(state: SaveState): void {
  if (typeof window === 'undefined' || !('localStorage' in window)) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors.
  }
}

export function exportStateJson(state: SaveState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(json: string): SaveState {
  const parsed: unknown = JSON.parse(json);
  return normalizeSaveState(parsed);
}
