import { pickNumericOptions, pickRandom, randInt } from '../../core/random';
import { playTone, speakQuickNumber } from '../../core/audio';
import type { GameModule } from '../../core/types';
import { COUNTABLE_ITEMS, type NamedItem } from '../../ui/icons';

export interface CountQuestionData {
  count: number;
  item: NamedItem;
}

export const countGame: GameModule<CountQuestionData, number> = {
  id: 'count',
  category: 'math',
  title: 'Count & Pick',
  shortTitle: 'Count & Pick',
  subtitle: 'Tap each one to count!',
  icon: '🍎',
  accent: '#ff7d6b',
  badge: 'Tap-to-Count',

  generateQuestion(difficulty) {
    const minCount = 1;
    const maxCount =
      difficulty.level === 1
        ? Math.min(10, difficulty.maxNumber)
        : difficulty.maxNumber;
    const count = randInt(minCount, maxCount);
    const item = pickRandom(COUNTABLE_ITEMS);
    const options = pickNumericOptions(count, 1, Math.max(4, maxCount), 4).map((value) => ({
      value,
      label: String(value),
      ariaLabel: `${value}`,
    }));

    return {
      promptText: `How many ${item.plural} do you see?`,
      spokenPrompt: `Count the ${item.plural}. How many are there?`,
      hintText: `Tap each ${item.singular} one by one to count them aloud!`,
      data: { count, item },
      correctAnswer: count,
      options,
      formatAnswer: (n) => `${n} ${n === 1 ? item.singular : item.plural}`,
    };
  },

  renderStage(container, data) {
    const tip = document.createElement('div');
    tip.className = 'stage-tip';
    tip.textContent = '👆 Tap objects to count them';

    const grid = document.createElement('div');
    grid.className = data.count <= 10 ? 'count-grid ten-frame' : 'count-grid wide-frame';

    let tappedCount = 0;

    for (let i = 0; i < data.count; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tap-object';
      btn.style.animationDelay = `${i * 0.03}s`;
      btn.setAttribute('aria-label', `${data.item.singular} ${i + 1}`);

      const emoji = document.createElement('span');
      emoji.className = 'tap-object-emoji';
      emoji.textContent = data.item.emoji;

      const badge = document.createElement('span');
      badge.className = 'tap-object-badge';
      badge.textContent = '';

      btn.append(emoji, badge);

      btn.addEventListener('click', () => {
        if (btn.classList.contains('counted')) {
          playTone('tap');
          return;
        }
        tappedCount++;
        btn.classList.add('counted');
        badge.textContent = String(tappedCount);
        tip.textContent = `Counting: ${tappedCount}`;
        playTone('count', tappedCount);
        speakQuickNumber(tappedCount);
      });

      grid.appendChild(btn);
    }

    container.append(tip, grid);
  },
};
