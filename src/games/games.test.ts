import { describe, expect, it } from 'vitest';
import { GAMES } from '../core/registry';
import type { DifficultyConfig } from '../core/types';

const DIFFICULTIES: DifficultyConfig[] = [
  { level: 1, maxNumber: 10, label: 'Starter' },
  { level: 2, maxNumber: 20, label: 'Explorer' },
  { level: 3, maxNumber: 30, label: 'Superstar' },
];

describe('Game module registry & generators', () => {
  it('registers unique game IDs', () => {
    const ids = GAMES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(7);
  });

  GAMES.forEach((game) => {
    describe(`${game.id} generator`, () => {
      DIFFICULTIES.forEach((difficulty) => {
        it(`always produces valid, unique choices for level ${difficulty.level} (max ${difficulty.maxNumber})`, () => {
          for (let i = 0; i < 40; i++) {
            const q = game.generateQuestion(difficulty);
            expect(q.promptText.length).toBeGreaterThan(0);
            expect(q.spokenPrompt.length).toBeGreaterThan(0);
            expect(q.hintText.length).toBeGreaterThan(0);
            expect(q.options.length).toBeGreaterThanOrEqual(2);

            const values = q.options.map((o) => o.value);
            expect(new Set(values).size).toBe(values.length);
            expect(values).toContain(q.correctAnswer);

            if (game.id === 'match') {
              // Ensure visual dots match the option value (never capped at 10!)
              q.options.forEach((opt) => {
                expect(opt.visualCount).toBe(opt.value);
              });
            }

            if (game.id === 'sequence') {
              // Ensure answers stay strictly inside maxNumber!
              expect(Number(q.correctAnswer)).toBeGreaterThanOrEqual(1);
              expect(Number(q.correctAnswer)).toBeLessThanOrEqual(difficulty.maxNumber);
              q.options.forEach((opt) => {
                expect(Number(opt.value)).toBeGreaterThanOrEqual(1);
                expect(Number(opt.value)).toBeLessThanOrEqual(difficulty.maxNumber);
              });
            }
          }
        });
      });
    });
  });

  it('compare game asks both MORE and FEWER questions', () => {
    const compare = GAMES.find((g) => g.id === 'compare')!;
    const modes = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const q = compare.generateQuestion(DIFFICULTIES[1]);
      modes.add((q.data as { mode: string }).mode);
    }
    expect(modes.has('more')).toBe(true);
    expect(modes.has('less')).toBe(true);
  });
});
