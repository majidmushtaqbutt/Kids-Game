import { describe, expect, it } from 'vitest';
import { GAMES } from '../core/registry';
import type { DifficultyConfig } from '../core/types';
import { generateAlphabetPuzzle } from './alphabet';
import { generateUrduHarufPuzzle, URDU_HARUF_UP_TO_ZAL } from './urduAlphabet';
import { generateNumberOrderQuestion } from './numberOrder';
import { MATCH_THEMES } from './matchPuzzle/data';
import { generateMatchRound } from './matchPuzzle';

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

  it('alphabet puzzle generates valid missing letters and draggable tray for all levels', () => {
    const l1 = generateAlphabetPuzzle(DIFFICULTIES[0]);
    expect(l1.letters.length).toBe(10);
    expect(l1.missingIndices.length).toBe(4);
    expect(l1.trayLetters.length).toBe(4);
    l1.missingIndices.forEach((idx) => {
      expect(l1.trayLetters.map((t) => t.letter)).toContain(l1.letters[idx]);
    });

    const l2 = generateAlphabetPuzzle(DIFFICULTIES[1]);
    expect(l2.letters.length).toBe(26);
    expect(l2.letters[0]).toBe('A');
    expect(l2.letters[25]).toBe('Z');
    expect(l2.missingIndices.length).toBe(7);
    expect(l2.trayLetters.length).toBe(7);

    const l3 = generateAlphabetPuzzle(DIFFICULTIES[2]);
    expect(l3.letters.length).toBe(26);
    expect(l3.missingIndices.length).toBe(10);
    expect(l3.trayLetters.length).toBe(12); // 10 missing + 2 distractors
    expect(new Set(l3.missingIndices).size).toBe(10);
  });

  it('all Match Puzzle themes generate valid, shuffled LKG pairs with no duplicate IDs', () => {
    expect(MATCH_THEMES.length).toBe(9);
    MATCH_THEMES.forEach((theme) => {
      DIFFICULTIES.forEach((difficulty) => {
        const round = generateMatchRound(theme, difficulty);
        expect(round.leftPairs.length).toBeGreaterThanOrEqual(3);
        expect(round.rightPairs.length).toBe(round.leftPairs.length);

        const leftIds = round.leftPairs.map((p) => p.id);
        const rightIds = round.rightPairs.map((p) => p.id);
        expect(new Set(leftIds).size).toBe(leftIds.length);
        expect(new Set(rightIds).size).toBe(rightIds.length);
        expect(rightIds.sort()).toEqual([...leftIds].sort());
      });
    });
  });

  it('urdu haruf puzzle stays strictly from Alif (ا) up to Zal (ذ)', () => {
    expect(URDU_HARUF_UP_TO_ZAL.map((h) => h.glyph)).toEqual([
      'ا', 'ب', 'پ', 'ت', 'ٹ', 'ث', 'ج', 'چ', 'ح', 'خ', 'د', 'ڈ', 'ذ',
    ]);

    DIFFICULTIES.forEach((difficulty) => {
      const puzzle = generateUrduHarufPuzzle(difficulty);
      expect(puzzle.haruf.length).toBe(13);
      expect(puzzle.haruf[0].glyph).toBe('ا');
      expect(puzzle.haruf[12].glyph).toBe('ذ');

      const expectedMissing = difficulty.level === 1 ? 4 : difficulty.level === 2 ? 6 : 8;
      expect(puzzle.missingIndices.length).toBe(expectedMissing);
      expect(puzzle.trayItems.length).toBe(expectedMissing);

      const trayGlyphs = puzzle.trayItems.map((t) => t.harf.glyph);
      puzzle.missingIndices.forEach((idx) => {
        expect(trayGlyphs).toContain(puzzle.haruf[idx].glyph);
      });
    });

    // Verify Alif (index 0) is truly randomized and can be missing across runs
    let alifWasMissing = false;
    for (let i = 0; i < 60; i++) {
      if (generateUrduHarufPuzzle(DIFFICULTIES[1]).missingIndices.includes(0)) {
        alifWasMissing = true;
        break;
      }
    }
    expect(alifWasMissing).toBe(true);
  });

  it('number order puzzles (before, after, between) strictly use numbers 1 to 20', () => {
    for (let i = 0; i < 60; i++) {
      const before = generateNumberOrderQuestion('before');
      expect(before.slots[0]).toBeNull();
      expect(before.slots[1]).toBeGreaterThanOrEqual(2);
      expect(before.slots[1]).toBeLessThanOrEqual(20);
      expect(before.answer).toBe(before.slots[1]! - 1);
      expect(before.answer).toBeGreaterThanOrEqual(1);

      const after = generateNumberOrderQuestion('after');
      expect(after.slots[1]).toBeNull();
      expect(after.slots[0]).toBeGreaterThanOrEqual(1);
      expect(after.slots[0]).toBeLessThanOrEqual(19);
      expect(after.answer).toBe(after.slots[0]! + 1);
      expect(after.answer).toBeLessThanOrEqual(20);

      const between = generateNumberOrderQuestion('between');
      expect(between.slots[1]).toBeNull();
      expect(between.slots[0]).toBeGreaterThanOrEqual(1);
      expect(between.slots[2]).toBeLessThanOrEqual(20);
      expect(between.answer).toBe(between.slots[0]! + 1);
      expect(between.slots[2]).toBe(between.answer + 1);

      [before, after, between].forEach((q) => {
        expect(q.choices.length).toBe(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.answer);
        q.choices.forEach((n) => {
          expect(n).toBeGreaterThanOrEqual(1);
          expect(n).toBeLessThanOrEqual(20);
        });
      });
    }
  });
});
