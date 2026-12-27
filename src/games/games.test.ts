import { describe, expect, it } from 'vitest';
import { GAMES } from '../core/registry';
import type { DifficultyConfig } from '../core/types';
import { generateAlphabetPuzzle } from './alphabet';
import { generateUrduHarufPuzzle, URDU_HARUF_UP_TO_ZAL } from './urduAlphabet';
import { generateNumberOrderBoard, ROWS_PER_BOARD } from './numberOrder';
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

  it('number order 4-row boards (before, after, between) strictly use unique numbers 1 to 20', () => {
    (['before', 'after', 'between'] as const).forEach((mode) => {
      for (let i = 0; i < 40; i++) {
        const board = generateNumberOrderBoard(mode);
        expect(board.rows.length).toBe(ROWS_PER_BOARD);
        expect(board.trayItems.length).toBe(ROWS_PER_BOARD);

        const answers = board.rows.map((r) => r.answer);
        expect(new Set(answers).size).toBe(ROWS_PER_BOARD);
        const trayValues = board.trayItems.map((t) => t.value);
        expect([...trayValues].sort((a, b) => a - b)).toEqual([...answers].sort((a, b) => a - b));

        board.rows.forEach((row) => {
          expect(row.answer).toBeGreaterThanOrEqual(1);
          expect(row.answer).toBeLessThanOrEqual(20);
          if (mode === 'before') {
            expect(row.slots[0]).toBeNull();
            expect(row.slots[1]).toBe(row.answer + 1);
            expect(row.slots[1]!).toBeLessThanOrEqual(20);
          } else if (mode === 'after') {
            expect(row.slots[1]).toBeNull();
            expect(row.slots[0]).toBe(row.answer - 1);
            expect(row.slots[0]!).toBeGreaterThanOrEqual(1);
          } else {
            expect(row.slots[1]).toBeNull();
            expect(row.slots[0]).toBe(row.answer - 1);
            expect(row.slots[2]).toBe(row.answer + 1);
            expect(row.slots[0]!).toBeGreaterThanOrEqual(1);
            expect(row.slots[2]!).toBeLessThanOrEqual(20);
          }
        });
      }
    });
  });
});
