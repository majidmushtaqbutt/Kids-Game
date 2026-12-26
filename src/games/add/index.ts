import { pickNumericOptions, randInt } from '../../core/random';
import { playTone, speakQuickNumber } from '../../core/audio';
import type { GameModule } from '../../core/types';

export interface AddQuestionData {
  a: number;
  b: number;
  leftEmoji: string;
  rightEmoji: string;
}

const LEFT_TOYS = ['🧸', '🍎', '⭐', '🐣'];
const RIGHT_TOYS = ['🚗', '🍌', '🎈', '🌼'];

export const addGame: GameModule<AddQuestionData, number> = {
  id: 'add',
  category: 'math',
  title: 'Little Adding',
  shortTitle: 'Little Adding',
  subtitle: 'Count them altogether',
  icon: '🧸',
  accent: '#54c99b',

  generateQuestion(difficulty) {
    const maxSum =
      difficulty.level === 1
        ? Math.min(8, difficulty.maxNumber)
        : Math.min(18, difficulty.maxNumber);
    const a = randInt(1, Math.max(1, maxSum - 1));
    const b = randInt(1, Math.max(1, maxSum - a));
    const sum = a + b;
    const pairIndex = randInt(0, LEFT_TOYS.length - 1);

    const options = pickNumericOptions(sum, 2, Math.max(5, maxSum), 4).map((value) => ({
      value,
      label: String(value),
      ariaLabel: String(value),
    }));

    return {
      promptText: `How many altogether? (${a} + ${b})`,
      spokenPrompt: `${a} plus ${b} makes how many altogether?`,
      hintText: `Start at ${a}, then tap and count the other group to add ${b}!`,
      data: {
        a,
        b,
        leftEmoji: LEFT_TOYS[pairIndex],
        rightEmoji: RIGHT_TOYS[pairIndex],
      },
      correctAnswer: sum,
      options,
    };
  },

  renderStage(container, data) {
    const tip = document.createElement('div');
    tip.className = 'stage-tip';
    tip.textContent = '👆 Tap each one to add them up!';

    const wrap = document.createElement('div');
    wrap.className = 'add-stage';

    let countedTotal = 0;

    const makeGroup = (count: number, emoji: string) => {
      const grp = document.createElement('div');
      grp.className = 'add-group';
      for (let i = 0; i < count; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tap-object small';
        btn.textContent = emoji;
        btn.style.animationDelay = `${i * 0.04}s`;
        btn.addEventListener('click', () => {
          if (btn.classList.contains('counted')) {
            playTone('tap');
            return;
          }
          countedTotal++;
          btn.classList.add('counted');
          tip.textContent = `Total so far: ${countedTotal}`;
          playTone('count', countedTotal);
          speakQuickNumber(countedTotal);
        });
        grp.appendChild(btn);
      }
      return grp;
    };

    const plus = document.createElement('div');
    plus.className = 'math-op';
    plus.textContent = '+';

    const eq = document.createElement('div');
    eq.className = 'math-op';
    eq.textContent = '= ?';

    wrap.append(makeGroup(data.a, data.leftEmoji), plus, makeGroup(data.b, data.rightEmoji), eq);
    container.append(tip, wrap);
  },
};
