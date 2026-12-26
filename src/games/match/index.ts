import { pickNumericOptions, pickRandom, randInt } from '../../core/random';
import type { ChoiceOption, GameModule } from '../../core/types';
import { COUNTABLE_ITEMS, type NamedItem } from '../../ui/icons';

export interface MatchQuestionData {
  target: number;
  item: NamedItem;
}

export const matchGame: GameModule<MatchQuestionData, number> = {
  id: 'match',
  category: 'math',
  title: 'Number Match',
  shortTitle: 'Number Match',
  subtitle: 'Find the matching group',
  icon: '🔢',
  accent: '#7c62f0',

  generateQuestion(difficulty) {
    // Keep visual groups readable in clean rows of 5 (fixes the original <=10 strawberry cap bug!).
    const maxMatch = difficulty.level === 1 ? Math.min(8, difficulty.maxNumber) : Math.min(15, difficulty.maxNumber);
    const target = randInt(1, maxMatch);
    const item = pickRandom(COUNTABLE_ITEMS);
    const nums = pickNumericOptions(target, 1, Math.max(4, maxMatch), 4);

    const options: ChoiceOption<number>[] = nums.map((value) => ({
      value,
      label: String(value),
      ariaLabel: `Group of ${value} ${value === 1 ? item.singular : item.plural}`,
      visualCount: value,
      visualEmoji: item.emoji,
    }));

    return {
      promptText: `Which box has exactly ${target} ${target === 1 ? item.singular : item.plural}?`,
      spokenPrompt: `Find the box that has ${target} ${target === 1 ? item.singular : item.plural}.`,
      hintText: `Look closely at each box and count the ${item.plural} in rows of five.`,
      data: { target, item },
      correctAnswer: target,
      options,
    };
  },

  renderStage(container, data) {
    const heroNum = document.createElement('div');
    heroNum.className = 'match-target';
    heroNum.textContent = String(data.target);

    const sub = document.createElement('div');
    sub.className = 'stage-tip';
    sub.textContent = `Find ${data.target} ${data.item.emoji}`;

    container.append(heroNum, sub);
  },

  renderOptionContent(button, option) {
    button.classList.add('choice-visual');
    const count = option.visualCount ?? Number(option.label);
    const emoji = option.visualEmoji ?? '🍓';

    // Exact visual count grouped into rows of 5 so kids can truly count them accurately.
    const dotGrid = document.createElement('div');
    dotGrid.className = 'mini-five-frame';

    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'mini-dot';
      span.textContent = emoji;
      dotGrid.appendChild(span);
    }

    button.appendChild(dotGrid);
  },
};
