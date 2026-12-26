import { pickRandom, shuffle } from '../../core/random';
import type { ChoiceOption, GameModule } from '../../core/types';

export interface PatternToken {
  id: string;
  emoji: string;
  name: string;
}

export interface PatternQuestionData {
  sequence: PatternToken[];
  missingIndex: number;
  ruleLabel: string;
}

const TOKEN_POOL: readonly PatternToken[] = [
  { id: 'red-circle', emoji: '🔴', name: 'red circle' },
  { id: 'blue-circle', emoji: '🔵', name: 'blue circle' },
  { id: 'yellow-star', emoji: '⭐', name: 'yellow star' },
  { id: 'green-leaf', emoji: '🍀', name: 'green clover' },
  { id: 'purple-heart', emoji: '💜', name: 'purple heart' },
  { id: 'orange-sun', emoji: '☀️', name: 'sun' },
  { id: 'pink-flower', emoji: '🌸', name: 'pink flower' },
];

export const patternGame: GameModule<PatternQuestionData, string> = {
  id: 'pattern',
  category: 'logic',
  title: 'Pattern Puzzle',
  shortTitle: 'Pattern Puzzle',
  subtitle: 'Find what comes next',
  icon: '🧩',
  accent: '#ff70a6',
  badge: 'NEW',

  generateQuestion(difficulty) {
    const picked = shuffle(TOKEN_POOL).slice(0, 4);
    const [A, B, C, D] = picked;

    type PatternTemplate = { label: string; tokens: PatternToken[]; used: PatternToken[] };
    const templates: PatternTemplate[] =
      difficulty.level === 1
        ? [{ label: 'AB', tokens: [A, B, A, B, A, B], used: [A, B] }]
        : difficulty.level === 2
          ? [
              { label: 'AB', tokens: [A, B, A, B, A, B], used: [A, B] },
              { label: 'AAB', tokens: [A, A, B, A, A, B], used: [A, B] },
            ]
          : [
              { label: 'AAB', tokens: [A, A, B, A, A, B], used: [A, B] },
              { label: 'ABC', tokens: [A, B, C, A, B, C], used: [A, B, C] },
              { label: 'ABB', tokens: [A, B, B, A, B, B], used: [A, B] },
            ];

    const chosen = pickRandom(templates);
    const missingIndex = chosen.tokens.length - 1;
    const answerToken = chosen.tokens[missingIndex];

    const distractorPool = [...chosen.used.filter((t) => t.id !== answerToken.id), C, D];
    const uniqueTokens = new Map<string, PatternToken>();
    uniqueTokens.set(answerToken.id, answerToken);
    for (const candidate of distractorPool) {
      if (uniqueTokens.size >= 4) break;
      uniqueTokens.set(candidate.id, candidate);
    }

    const options: ChoiceOption<string>[] = shuffle([...uniqueTokens.values()]).map((tok) => ({
      value: tok.id,
      label: tok.emoji,
      sublabel: tok.name,
      ariaLabel: tok.name,
    }));

    const spokenPattern = chosen.tokens
      .slice(0, missingIndex)
      .map((t) => t.name)
      .join(', ');

    return {
      promptText: 'What comes next in the pattern?',
      spokenPrompt: `Look at the pattern: ${spokenPattern}. What comes next?`,
      hintText: `Say the pattern out loud to hear what repeats! (${chosen.label})`,
      data: {
        sequence: chosen.tokens,
        missingIndex,
        ruleLabel: chosen.label,
      },
      correctAnswer: answerToken.id,
      options,
      formatAnswer: (id) => uniqueTokens.get(id)?.name ?? id,
    };
  },

  renderStage(container, data) {
    const row = document.createElement('div');
    row.className = 'pattern-row';

    data.sequence.forEach((tok, idx) => {
      const box = document.createElement('div');
      box.className = `pattern-tile${idx === data.missingIndex ? ' missing' : ''}`;
      box.style.animationDelay = `${idx * 0.05}s`;
      box.textContent = idx === data.missingIndex ? '?' : tok.emoji;
      row.appendChild(box);
    });

    const tip = document.createElement('div');
    tip.className = 'stage-tip';
    tip.textContent = 'Spot the repeating rhythm!';

    container.append(row, tip);
  },
};
