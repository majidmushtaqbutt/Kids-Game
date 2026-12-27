import type { GameCategory, GameModule } from './types';
import { countGame } from '../games/count';
import { matchGame } from '../games/match';
import { sequenceGame } from '../games/sequence';
import { NUMBER_ORDER_GAMES } from '../games/numberOrder';
import { compareGame } from '../games/compare';
import { addGame } from '../games/add';
import { patternGame } from '../games/pattern';
import { oddOneOutGame } from '../games/oddOneOut';
import { alphabetGame } from '../games/alphabet';
import { urduHarufGame } from '../games/urduAlphabet';
import { MATCH_PUZZLE_GAMES } from '../games/matchPuzzle';

/**
 * Central plugin registry.
 * To add a new puzzle or game in the future:
 *   1. Create `src/games/<name>/index.ts` implementing `GameModule`.
 *   2. Import and append it to `GAMES` below!
 */
export const GAMES: readonly GameModule<any, any>[] = [
  countGame,
  matchGame,
  sequenceGame,
  ...NUMBER_ORDER_GAMES,
  compareGame,
  addGame,
  patternGame,
  oddOneOutGame,
  alphabetGame,
  urduHarufGame,
  ...MATCH_PUZZLE_GAMES,
];

export function getGameById(id: string): GameModule<any, any> | undefined {
  return GAMES.find((game) => game.id === id);
}

export function getGamesByCategory(category: GameCategory | 'all'): GameModule<any, any>[] {
  if (category === 'all') return [...GAMES];
  return GAMES.filter((game) => game.category === category);
}
