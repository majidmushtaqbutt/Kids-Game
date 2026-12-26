import { pickNumericOptions, randInt } from '../../core/random';
import type { GameModule } from '../../core/types';

export interface SequenceQuestionData {
  nums: number[];
  missingIndex: number;
  gap: number;
}

export const sequenceGame: GameModule<SequenceQuestionData, number> = {
  id: 'sequence',
  category: 'math',
  title: "What's Next?",
  shortTitle: "What's Next?",
  subtitle: 'Complete the number train',
  icon: '🚂',
  accent: '#42b8e8',

  generateQuestion(difficulty) {
    const maxNum = Math.max(6, difficulty.maxNumber);
    // Level 1 counts by 1s; Level 2 by 1s–2s; Level 3 skip-counts by 2s–5s while staying <= maxNum!
    const possibleGaps =
      difficulty.level === 1 ? [1] : difficulty.level === 2 ? [1, 2] : [2, 3, 4, 5].filter((g) => 1 + g * 3 <= maxNum);
    const gap = possibleGaps[randInt(0, Math.max(0, possibleGaps.length - 1))] || 1;

    const maxStart = Math.max(1, maxNum - gap * 3);
    const start = randInt(1, maxStart);
    const nums = [start, start + gap, start + gap * 2, start + gap * 3];
    const missingIndex = randInt(1, 3);
    const correctAnswer = nums[missingIndex];

    const spokenSequence = nums
      .map((n, idx) => (idx === missingIndex ? 'blank' : String(n)))
      .join(', ');

    const options = pickNumericOptions(correctAnswer, 1, maxNum, 4).map((value) => ({
      value,
      label: String(value),
      ariaLabel: String(value),
    }));

    return {
      promptText: 'Which number is missing from the train?',
      spokenPrompt: `Which number is missing? ${spokenSequence}.`,
      hintText:
        gap === 1
          ? 'Each car goes up by 1!'
          : `Each car jumps up by ${gap}!`,
      data: { nums, missingIndex, gap },
      correctAnswer,
      options,
    };
  },

  renderStage(container, data) {
    const track = document.createElement('div');
    track.className = 'sequence-train';

    const engine = document.createElement('div');
    engine.className = 'train-engine';
    engine.textContent = '🚂';
    track.appendChild(engine);

    data.nums.forEach((n, idx) => {
      const car = document.createElement('div');
      car.className = `seq-box${idx === data.missingIndex ? ' missing' : ''}`;
      car.style.animationDelay = `${idx * 0.06}s`;
      car.textContent = idx === data.missingIndex ? '?' : String(n);
      track.appendChild(car);
    });

    const helper = document.createElement('div');
    helper.className = 'stage-tip';
    helper.textContent = `Pattern: +${data.gap} each step`;

    container.append(track, helper);
  },
};
