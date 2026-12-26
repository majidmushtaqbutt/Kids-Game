import type { SaveState } from './types';

export interface SessionState {
  gameId: string;
  totalQuestions: number;
  currentIndex: number; // 0-based
  score: number;
  starsEarned: number;
  streak: number;
  attemptsOnCurrent: number;
  resolved: boolean;
  complete: boolean;
}

export function createSession(gameId: string, totalQuestions: number): SessionState {
  return {
    gameId,
    totalQuestions: Math.max(1, totalQuestions),
    currentIndex: 0,
    score: 0,
    starsEarned: 0,
    streak: 0,
    attemptsOnCurrent: 0,
    resolved: false,
    complete: false,
  };
}

/**
 * Records an answer attempt and updates both session state and persistent save state.
 * Gentle retry mode: on the first wrong tap, the child gets another try with a hint!
 */
export function recordAttempt(
  session: SessionState,
  save: SaveState,
  isCorrect: boolean,
  maxAttempts = 2,
): {
  session: SessionState;
  save: SaveState;
  outcome: 'correct-first' | 'correct-retry' | 'retry' | 'reveal';
  starsAdded: number;
} {
  if (session.resolved) {
    return { session, save, outcome: 'reveal', starsAdded: 0 };
  }

  const attempts = session.attemptsOnCurrent + 1;

  if (isCorrect) {
    const firstTry = attempts === 1;
    // Reward 2 stars for a first-try correct answer, 1 star for trying again and succeeding!
    const starsAdded = firstTry ? 2 : 1;
    const newStreak = session.streak + 1;
    const prevGame = save.perGame[session.gameId] ?? { played: 0, correct: 0, bestStreak: 0 };

    return {
      outcome: firstTry ? 'correct-first' : 'correct-retry',
      starsAdded,
      session: {
        ...session,
        attemptsOnCurrent: attempts,
        score: session.score + 1,
        starsEarned: session.starsEarned + starsAdded,
        streak: newStreak,
        resolved: true,
      },
      save: {
        ...save,
        totalStars: save.totalStars + starsAdded,
        starBalance: save.starBalance + starsAdded,
        totalPlayed: save.totalPlayed + 1,
        totalCorrect: save.totalCorrect + 1,
        bestStreak: Math.max(save.bestStreak, newStreak),
        perGame: {
          ...save.perGame,
          [session.gameId]: {
            played: prevGame.played + 1,
            correct: prevGame.correct + 1,
            bestStreak: Math.max(prevGame.bestStreak, newStreak),
          },
        },
      },
    };
  }

  if (attempts < maxAttempts) {
    return {
      outcome: 'retry',
      starsAdded: 0,
      session: {
        ...session,
        attemptsOnCurrent: attempts,
      },
      save,
    };
  }

  // Final wrong attempt: gently reveal the correct answer and record attempt.
  const prevGame = save.perGame[session.gameId] ?? { played: 0, correct: 0, bestStreak: 0 };
  return {
    outcome: 'reveal',
    starsAdded: 0,
    session: {
      ...session,
      attemptsOnCurrent: attempts,
      streak: 0,
      resolved: true,
    },
    save: {
      ...save,
      totalPlayed: save.totalPlayed + 1,
      perGame: {
        ...save.perGame,
        [session.gameId]: {
          ...prevGame,
          played: prevGame.played + 1,
        },
      },
    },
  };
}

export function advanceSession(session: SessionState): SessionState {
  const nextIndex = session.currentIndex + 1;
  if (nextIndex >= session.totalQuestions) {
    return {
      ...session,
      currentIndex: session.totalQuestions - 1,
      complete: true,
      resolved: true,
    };
  }
  return {
    ...session,
    currentIndex: nextIndex,
    attemptsOnCurrent: 0,
    resolved: false,
  };
}

export function getProgressPercent(session: SessionState): number {
  const completedCount = session.resolved ? session.currentIndex + 1 : session.currentIndex;
  return Math.min(100, Math.round((completedCount / session.totalQuestions) * 100));
}

export function createParentalGate(): { a: number; b: number; answer: number } {
  const a = 6 + Math.floor(Math.random() * 7); // 6..12
  const b = 4 + Math.floor(Math.random() * 6); // 4..9
  return { a, b, answer: a + b };
}
