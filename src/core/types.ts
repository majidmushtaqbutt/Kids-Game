export type GameCategory = 'math' | 'english' | 'urdu' | 'matching' | 'logic' | 'memory' | 'shapes';

export type DifficultyLevel = 1 | 2 | 3;

export interface DifficultyConfig {
  level: DifficultyLevel;
  maxNumber: number;
  label: string;
}

export interface ChoiceOption<TAnswer = string | number> {
  value: TAnswer;
  label: string;
  sublabel?: string;
  ariaLabel?: string;
  /** Optional custom visual tokens (e.g., dot counts for Number Match) */
  visualCount?: number;
  visualEmoji?: string;
}

export interface GeneratedQuestion<TData = unknown, TAnswer = string | number> {
  promptText: string;
  spokenPrompt: string;
  hintText: string;
  data: TData;
  correctAnswer: TAnswer;
  options: ChoiceOption<TAnswer>[];
  /** Format the correct answer for friendly feedback text */
  formatAnswer?: (answer: TAnswer) => string;
}

export type ToneKind = 'tap' | 'count' | 'snap' | 'pop' | 'correct' | 'wrong' | 'win' | 'lose' | 'reward';

export interface GameRoundOutcome {
  won: boolean;
  /** Number of items correctly solved (optional, defaults to 1 if won else 0) */
  solvedCount?: number;
  /** Stars awarded directly by a custom interactive puzzle */
  starsEarned?: number;
}

export interface GameContext {
  speak: (text: string) => void;
  playTone: (kind: ToneKind, countStep?: number) => void;
  submitAnswer: (value: string | number) => void;
  /** Used by custom interactive games (drag-and-drop, memory, etc.) to report win/lose directly */
  reportCustomResult?: (outcome: GameRoundOutcome) => void;
  /** Optional difficulty config for custom interactive games */
  difficulty?: DifficultyConfig;
}

export interface GameModule<TData = unknown, TAnswer extends string | number = string | number> {
  id: string;
  category: GameCategory;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: string;
  accent: string;
  /** Optional tags displayed on card */
  badge?: string;
  /** When true, the game renders its own interactive controls (drag-and-drop, check button, win/lose effects) inside the stage instead of standard choice buttons. */
  customMode?: boolean;
  generateQuestion: (difficulty: DifficultyConfig) => GeneratedQuestion<TData, TAnswer>;
  renderStage: (container: HTMLElement, data: TData, ctx: GameContext) => void;
  /** Optional custom option renderer; otherwise uses standard ChoiceOption buttons */
  renderOptionContent?: (button: HTMLButtonElement, option: ChoiceOption<TAnswer>) => void;
}

export interface GameStats {
  played: number;
  correct: number;
  bestStreak: number;
}

export interface StickerDef {
  id: string;
  name: string;
  emoji: string;
  cost: number;
  theme: string;
}

export interface ParentReward {
  id: string;
  title: string;
  emoji: string;
  cost: number;
  active: boolean;
}

export interface RewardClaim {
  id: string;
  rewardId: string;
  title: string;
  emoji: string;
  cost: number;
  claimedAt: string;
  status: 'pending' | 'given';
}

export interface AppSettings {
  childName: string;
  soundOn: boolean;
  voiceOn: boolean;
  voiceLang: string;
  difficulty: DifficultyLevel;
  maxNumber: number;
  questionsPerRound: number;
}

export interface SaveState {
  version: 1;
  /** Lifetime total stars earned (never decreases when spending) */
  totalStars: number;
  /** Spendable stars balance for stickers & parent-defined rewards */
  starBalance: number;
  bestStreak: number;
  totalPlayed: number;
  totalCorrect: number;
  perGame: Record<string, GameStats>;
  unlockedStickers: string[];
  parentRewards: ParentReward[];
  claims: RewardClaim[];
  settings: AppSettings;
}

export type AppView = 'home' | 'game' | 'rewards' | 'parent';
