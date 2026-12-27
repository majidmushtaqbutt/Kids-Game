import { pickNumericOptions, randInt } from '../../core/random';
import type { GameModule } from '../../core/types';

export type NumberOrderMode = 'before' | 'after' | 'between';

export interface NumberOrderData {
  mode: NumberOrderMode;
  slots: Array<number | null>; // null indicates the '?' missing slot
  answer: number;
  neighbors: number[]; // mini number-line helper (e.g. 6, 7, 8, 9, 10)
}

export function generateNumberOrderQuestion(mode: NumberOrderMode): NumberOrderData {
  // Strictly uses numbers 1 to 20 as requested!
  if (mode === 'before') {
    const anchor = randInt(2, 20);
    const answer = anchor - 1; // strictly 1..19
    return {
      mode,
      slots: [null, anchor],
      answer,
      neighbors: buildNeighbors(answer),
    };
  }

  if (mode === 'after') {
    const anchor = randInt(1, 19);
    const answer = anchor + 1; // strictly 2..20
    return {
      mode,
      slots: [anchor, null],
      answer,
      neighbors: buildNeighbors(answer),
    };
  }

  // 'between'
  const left = randInt(1, 18);
  const answer = left + 1; // strictly 2..19
  const right = left + 2; // strictly 3..20
  return {
    mode,
    slots: [left, null, right],
    answer,
    neighbors: buildNeighbors(answer),
  };
}

function buildNeighbors(center: number): number[] {
  const start = Math.max(1, Math.min(16, center - 2));
  return [start, start + 1, start + 2, start + 3, start + 4];
}

function createNumberOrderGame(config: {
  id: string;
  mode: NumberOrderMode;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: string;
  accent: string;
}): GameModule<NumberOrderData, number> {
  return {
    id: config.id,
    category: 'math',
    title: config.title,
    shortTitle: config.shortTitle,
    subtitle: config.subtitle,
    icon: config.icon,
    accent: config.accent,
    badge: '1–20',

    generateQuestion() {
      const data = generateNumberOrderQuestion(config.mode);
      const options = pickNumericOptions(data.answer, 1, 20, 4).map((value) => ({
        value,
        label: String(value),
        ariaLabel: String(value),
      }));

      let promptText = '';
      let spokenPrompt = '';
      let hintText = '';

      if (config.mode === 'before') {
        const anchor = data.slots[1]!;
        promptText = `What comes BEFORE ${anchor}?`;
        spokenPrompt = `Which number comes right before ${anchor}?`;
        hintText = `Count down one step from ${anchor}!`;
      } else if (config.mode === 'after') {
        const anchor = data.slots[0]!;
        promptText = `What comes AFTER ${anchor}?`;
        spokenPrompt = `Which number comes right after ${anchor}?`;
        hintText = `Count up one step from ${anchor}!`;
      } else {
        const left = data.slots[0]!;
        const right = data.slots[2]!;
        promptText = `What comes BETWEEN ${left} and ${right}?`;
        spokenPrompt = `Which number comes in between ${left} and ${right}?`;
        hintText = `Count forward from ${left}: ${left}, blank, ${right}!`;
      }

      return {
        promptText,
        spokenPrompt,
        hintText,
        data,
        correctAnswer: data.answer,
        options,
      };
    },

    renderStage(container, data) {
      const row = document.createElement('div');
      row.className = 'order-row';

      data.slots.forEach((val, idx) => {
        if (idx > 0) {
          const arrow = document.createElement('span');
          arrow.className = 'order-arrow';
          arrow.textContent = '➜';
          arrow.setAttribute('aria-hidden', 'true');
          row.appendChild(arrow);
        }

        const box = document.createElement('div');
        box.className = `order-tile${val === null ? ' is-missing' : ''}`;
        box.style.animationDelay = `${idx * 0.08}s`;
        box.textContent = val === null ? '?' : String(val);
        row.appendChild(box);
      });

      const labelMap: Record<NumberOrderMode, string> = {
        before: '⬅️ Find the number right before!',
        after: '➡️ Find the number right after!',
        between: '🎯 Find the missing middle number!',
      };

      const tip = document.createElement('div');
      tip.className = 'stage-tip';
      tip.textContent = labelMap[data.mode];

      container.append(row, tip);
    },
  };
}

export const beforeGame = createNumberOrderGame({
  id: 'num-before',
  mode: 'before',
  title: 'What Comes Before?',
  shortTitle: 'Comes Before',
  subtitle: 'Find the number before (1–20)',
  icon: '⬅️',
  accent: '#ff8f5c',
});

export const afterGame = createNumberOrderGame({
  id: 'num-after',
  mode: 'after',
  title: 'What Comes After?',
  shortTitle: 'Comes After',
  subtitle: 'Find the number after (1–20)',
  icon: '➡️',
  accent: '#46b6ee',
});

export const betweenGame = createNumberOrderGame({
  id: 'num-between',
  mode: 'between',
  title: 'What Comes Between?',
  shortTitle: 'Comes Between',
  subtitle: 'Fill the middle number (1–20)',
  icon: '↔️',
  accent: '#54c99b',
});

export const NUMBER_ORDER_GAMES: readonly GameModule<NumberOrderData, number>[] = [
  beforeGame,
  afterGame,
  betweenGame,
];
