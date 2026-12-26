import { pickRandom, randInt } from '../../core/random';
import { playTone, speakQuickNumber } from '../../core/audio';
import type { GameModule } from '../../core/types';
import { COUNTABLE_ITEMS, type NamedItem } from '../../ui/icons';

export type CompareMode = 'more' | 'less';
export type CompareSide = 'left' | 'right';

export interface CompareQuestionData {
  leftCount: number;
  rightCount: number;
  mode: CompareMode;
  item: NamedItem;
}

export const compareGame: GameModule<CompareQuestionData, CompareSide> = {
  id: 'compare',
  category: 'math',
  title: 'More or Less',
  shortTitle: 'More or Less',
  subtitle: 'Compare two groups',
  icon: '🐣',
  accent: '#ffad42',

  generateQuestion(difficulty) {
    const maxSide = difficulty.level === 1 ? Math.min(7, difficulty.maxNumber) : Math.min(12, difficulty.maxNumber);
    const leftCount = randInt(1, maxSide);
    let rightCount = randInt(1, maxSide);
    while (rightCount === leftCount) {
      rightCount = randInt(1, maxSide);
    }

    // Now genuinely tests BOTH "more" AND "less"!
    const mode: CompareMode = Math.random() < 0.5 ? 'more' : 'less';
    const item = pickRandom(COUNTABLE_ITEMS);
    const correctAnswer: CompareSide =
      mode === 'more'
        ? leftCount > rightCount
          ? 'left'
          : 'right'
        : leftCount < rightCount
          ? 'left'
          : 'right';

    const word = mode === 'more' ? 'MORE' : 'FEWER';

    return {
      promptText: `Which side has ${word} ${item.plural}?`,
      spokenPrompt: `Look at both groups. Which side has ${word.toLowerCase()} ${item.plural}?`,
      hintText: `Tap each ${item.singular} on both sides to count them carefully!`,
      data: { leftCount, rightCount, mode, item },
      correctAnswer,
      options: [
        { value: 'left', label: '⬅ Left', ariaLabel: 'Left side' },
        { value: 'right', label: 'Right ➡', ariaLabel: 'Right side' },
      ],
      formatAnswer: (side) => (side === 'left' ? 'Left side' : 'Right side'),
    };
  },

  renderStage(container, data) {
    const wrap = document.createElement('div');
    wrap.className = 'compare-wrap';

    const sides: Array<{ side: CompareSide; label: string; count: number }> = [
      { side: 'left', label: 'Left', count: data.leftCount },
      { side: 'right', label: 'Right', count: data.rightCount },
    ];

    sides.forEach((s) => {
      const box = document.createElement('div');
      box.className = 'compare-group';

      const header = document.createElement('div');
      header.className = 'group-label';
      header.textContent = s.label;

      const itemsWrap = document.createElement('div');
      itemsWrap.className = 'compare-items';

      let sideCount = 0;
      for (let i = 0; i < s.count; i++) {
        const obj = document.createElement('button');
        obj.type = 'button';
        obj.className = 'tap-object small';
        obj.textContent = data.item.emoji;
        obj.addEventListener('click', () => {
          if (obj.classList.contains('counted')) {
            playTone('tap');
            return;
          }
          sideCount++;
          obj.classList.add('counted');
          header.textContent = `${s.label} (${sideCount})`;
          playTone('count', sideCount);
          speakQuickNumber(sideCount);
        });
        itemsWrap.appendChild(obj);
      }

      box.append(header, itemsWrap);
      wrap.appendChild(box);
    });

    container.appendChild(wrap);
  },
};
