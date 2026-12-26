import { pickRandom, shuffle } from '../../core/random';
import type { ChoiceOption, GameModule } from '../../core/types';

interface OddCategory {
  id: string;
  label: string;
  items: Array<{ id: string; emoji: string; name: string }>;
}

export interface OddOneOutData {
  groupLabel: string;
  oddLabel: string;
  shown: Array<{ id: string; emoji: string; name: string }>;
}

const CATEGORIES: readonly OddCategory[] = [
  {
    id: 'fruits',
    label: 'fruits',
    items: [
      { id: 'apple', emoji: '🍎', name: 'apple' },
      { id: 'banana', emoji: '🍌', name: 'banana' },
      { id: 'grapes', emoji: '🍇', name: 'grapes' },
      { id: 'orange', emoji: '🍊', name: 'orange' },
      { id: 'strawberry', emoji: '🍓', name: 'strawberry' },
    ],
  },
  {
    id: 'vehicles',
    label: 'vehicles',
    items: [
      { id: 'car', emoji: '🚗', name: 'car' },
      { id: 'bus', emoji: '🚌', name: 'bus' },
      { id: 'train', emoji: '🚂', name: 'train' },
      { id: 'plane', emoji: '✈️', name: 'airplane' },
      { id: 'boat', emoji: '⛵', name: 'boat' },
    ],
  },
  {
    id: 'animals',
    label: 'animals',
    items: [
      { id: 'cat', emoji: '🐱', name: 'cat' },
      { id: 'dog', emoji: '🐶', name: 'dog' },
      { id: 'lion', emoji: '🦁', name: 'lion' },
      { id: 'elephant', emoji: '🐘', name: 'elephant' },
      { id: 'bunny', emoji: '🐰', name: 'bunny' },
    ],
  },
  {
    id: 'sky',
    label: 'things in the sky',
    items: [
      { id: 'sun', emoji: '☀️', name: 'sun' },
      { id: 'moon', emoji: '🌙', name: 'moon' },
      { id: 'cloud', emoji: '☁️', name: 'cloud' },
      { id: 'rainbow', emoji: '🌈', name: 'rainbow' },
      { id: 'star', emoji: '⭐', name: 'star' },
    ],
  },
];

export const oddOneOutGame: GameModule<OddOneOutData, string> = {
  id: 'odd-one-out',
  category: 'logic',
  title: 'Odd One Out',
  shortTitle: 'Odd One Out',
  subtitle: 'Spot what does not belong',
  icon: '🔍',
  accent: '#9c73f5',
  badge: 'NEW',

  generateQuestion() {
    const [mainCat, oddCat] = shuffle(CATEGORIES).slice(0, 2);
    const sameThree = shuffle(mainCat.items).slice(0, 3);
    const oddItem = pickRandom(oddCat.items);
    const shown = shuffle([...sameThree, oddItem]);

    const options: ChoiceOption<string>[] = shown.map((item) => ({
      value: item.id,
      label: item.emoji,
      sublabel: item.name,
      ariaLabel: item.name,
    }));

    return {
      promptText: 'Which one does NOT belong?',
      spokenPrompt: 'Three things belong together, and one is different. Which one does not belong?',
      hintText: `Look closely — three of them are ${mainCat.label}!`,
      data: {
        groupLabel: mainCat.label,
        oddLabel: oddItem.name,
        shown,
      },
      correctAnswer: oddItem.id,
      options,
      formatAnswer: () => oddItem.name,
    };
  },

  renderStage(container, data) {
    const row = document.createElement('div');
    row.className = 'pattern-row';

    data.shown.forEach((item, idx) => {
      const tile = document.createElement('div');
      tile.className = 'pattern-tile';
      tile.style.animationDelay = `${idx * 0.05}s`;
      tile.textContent = item.emoji;
      row.appendChild(tile);
    });

    const tip = document.createElement('div');
    tip.className = 'stage-tip';
    tip.textContent = 'Find the sneaky one below!';

    container.append(row, tip);
  },
};
