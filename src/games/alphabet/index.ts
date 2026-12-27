import { pickRandom, shuffle } from '../../core/random';
import type { ChoiceOption, DifficultyConfig, GameModule } from '../../core/types';
import {
  burstMiniSparkle,
  burstOopsEffect,
  burstVictoryEffect,
} from '../../ui/confetti';

const FULL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const TILE_COLORS = ['blue', 'green', 'orange', 'purple', 'red', 'yellow'] as const;

export interface AlphabetQuestionData {
  letters: string[];
  missingIndices: number[];
  /** Shuffled draggable letter tokens (includes distractors on Superstar level) */
  trayLetters: Array<{ id: string; letter: string }>;
  maxHearts: number;
  rangeLabel: string;
}

export function generateAlphabetPuzzle(difficulty: DifficultyConfig): AlphabetQuestionData {
  let letters: string[];
  let missingCount: number;
  let distractorCount = 0;
  let rangeLabel: string;

  if (difficulty.level === 1) {
    // Friendly 10-letter slice for Starter learners
    const slices = [
      { start: 0, len: 10, label: 'A to J' },
      { start: 8, len: 10, label: 'I to R' },
      { start: 16, len: 10, label: 'Q to Z' },
    ];
    const picked = pickRandom(slices);
    letters = FULL_ALPHABET.slice(picked.start, picked.start + picked.len);
    missingCount = 4;
    rangeLabel = picked.label;
  } else if (difficulty.level === 2) {
    // Full A–Z worksheet board matching the classic 5-column layout!
    letters = [...FULL_ALPHABET];
    missingCount = 7;
    rangeLabel = 'A to Z';
  } else {
    letters = [...FULL_ALPHABET];
    missingCount = 10;
    distractorCount = 2;
    rangeLabel = 'A to Z Challenge';
  }

  // Always keep the first letter visible as a helpful anchor (like "A" on the worksheet),
  // and pick distinct blank positions across the rest of the board.
  const candidateIndices = letters.map((_, idx) => idx).filter((idx) => idx > 0);
  const missingIndices = shuffle(candidateIndices)
    .slice(0, Math.min(missingCount, candidateIndices.length))
    .sort((a, b) => a - b);

  const missingLetters = missingIndices.map((idx) => letters[idx]);
  const usedSet = new Set(missingLetters);

  const distractorPool = FULL_ALPHABET.filter((ch) => !usedSet.has(ch));
  const distractors = shuffle(distractorPool).slice(0, distractorCount);

  const trayLetters = shuffle([...missingLetters, ...distractors]).map((letter, idx) => ({
    id: `tile-${letter}-${idx}`,
    letter,
  }));

  return {
    letters,
    missingIndices,
    trayLetters,
    maxHearts: 3,
    rangeLabel,
  };
}

export const alphabetGame: GameModule<AlphabetQuestionData, string> = {
  id: 'alphabet',
  category: 'words',
  title: 'Missing Alphabet',
  shortTitle: 'Missing Letters',
  subtitle: 'Drag letters to fill the boxes',
  icon: '🔤',
  accent: '#ff9d5c',
  badge: 'DRAG & DROP',
  customMode: true,

  generateQuestion(difficulty) {
    const data = generateAlphabetPuzzle(difficulty);
    const firstMissing = data.letters[data.missingIndices[0]] ?? 'A';
    const options: ChoiceOption<string>[] = [
      { value: firstMissing, label: firstMissing },
      { value: firstMissing === 'A' ? 'B' : 'A', label: firstMissing === 'A' ? 'B' : 'A' },
    ];

    return {
      promptText: `Fill in the blank tiles! (${data.rangeLabel})`,
      spokenPrompt: `Drag the missing letters into the blank boxes from ${data.rangeLabel}!`,
      hintText: 'Say the ABC song softly and drag each letter into its matching spot!',
      data,
      correctAnswer: firstMissing,
      options,
    };
  },

  renderStage(container, data, ctx) {
    const missingSet = new Set(data.missingIndices);
    // Maps blank tile index -> placed tray token id
    const placements = new Map<number, string>();
    // Blank tile indices already verified correct and locked
    const lockedSlots = new Set<number>();
    const tokenById = new Map(data.trayLetters.map((t) => [t.id, t.letter]));

    let hearts = data.maxHearts;
    let finished = false;
    let hadMistake = false;
    let selectedTokenId: string | null = null;

    // Wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'alpha-game';

    // Status row: hearts + remaining counter + tip
    const statusRow = document.createElement('div');
    statusRow.className = 'alpha-status';

    const heartsEl = document.createElement('div');
    heartsEl.className = 'alpha-hearts';
    heartsEl.setAttribute('aria-label', 'Hearts left');

    const progressPill = document.createElement('div');
    progressPill.className = 'stage-tip';

    statusRow.append(heartsEl, progressPill);

    // Board (5-column pastel lined tiles!)
    const board = document.createElement('div');
    board.className = 'alpha-board';

    const slotEls = new Map<number, HTMLButtonElement>();

    data.letters.forEach((letter, idx) => {
      const color = TILE_COLORS[idx % TILE_COLORS.length];
      const isMissing = missingSet.has(idx);

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `alpha-tile color-${color}${isMissing ? ' is-blank' : ' is-given'}`;
      tile.dataset.index = String(idx);
      tile.style.animationDelay = `${idx * 0.018}s`;

      // Handwriting guide lines inside every tile (matching the uploaded worksheet!)
      const lines = document.createElement('span');
      lines.className = 'alpha-lines';
      lines.setAttribute('aria-hidden', 'true');

      const charSpan = document.createElement('span');
      charSpan.className = 'alpha-char';
      charSpan.textContent = isMissing ? '' : letter;

      tile.append(lines, charSpan);

      if (isMissing) {
        tile.setAttribute('aria-label', `Blank letter box ${idx + 1}`);
        slotEls.set(idx, tile);
        attachSlotInteraction(tile, idx);
      } else {
        tile.disabled = true;
        tile.setAttribute('aria-label', `Letter ${letter}`);
      }

      board.appendChild(tile);
    });

    // Draggable Missing Letters Tray
    const trayBox = document.createElement('div');
    trayBox.className = 'alpha-tray-wrap';

    const trayTitle = document.createElement('div');
    trayTitle.className = 'alpha-tray-title';
    trayTitle.textContent = '🧲 Drag letters to boxes — drag back or swap anytime!';

    const tray = document.createElement('div');
    tray.className = 'alpha-tray';

    const tokenEls = new Map<string, HTMLButtonElement>();
    data.trayLetters.forEach((tok) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alpha-drag-tile';
      btn.dataset.tokenId = tok.id;
      btn.textContent = tok.letter;
      btn.setAttribute('aria-label', `Letter ${tok.letter}`);

      attachPointerDrag(btn, tok.id, tok.letter);
      tray.appendChild(btn);
      tokenEls.set(tok.id, btn);
    });

    trayBox.append(trayTitle, tray);

    // Feedback banner (shows prominent win or lose effect messages!)
    const banner = document.createElement('div');
    banner.className = 'alpha-banner';
    banner.setAttribute('aria-live', 'polite');

    // Action row
    const actionRow = document.createElement('div');
    actionRow.className = 'action-row';

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'primary-btn alpha-check-btn';
    checkBtn.textContent = '✨ Check My Letters!';
    checkBtn.addEventListener('click', checkBoard);

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'secondary-btn';
    hintBtn.textContent = '💡 Help Me Place One';
    hintBtn.addEventListener('click', giveOneHint);

    actionRow.append(hintBtn, checkBtn);

    wrapper.append(statusRow, board, trayBox, banner, actionRow);
    container.appendChild(wrapper);

    function renderHearts(): void {
      heartsEl.innerHTML = '';
      for (let i = 0; i < data.maxHearts; i++) {
        const h = document.createElement('span');
        h.className = `heart-icon${i < hearts ? ' alive' : ' lost'}`;
        h.textContent = i < hearts ? '❤️' : '🤍';
        heartsEl.appendChild(h);
      }
    }

    function syncUI(): void {
      renderHearts();
      const placedTokenIds = new Set(placements.values());
      const filledCount = placements.size;
      const totalMissing = data.missingIndices.length;

      progressPill.textContent = `Placed: ${filledCount} / ${totalMissing}`;

      // Update slot visuals
      slotEls.forEach((tile, idx) => {
        const charSpan = tile.querySelector('.alpha-char') as HTMLElement;
        const tokId = placements.get(idx);
        const letter = tokId ? tokenById.get(tokId) ?? '' : '';

        charSpan.textContent = letter;
        tile.classList.toggle('is-filled', Boolean(tokId));
        tile.classList.toggle('is-locked', lockedSlots.has(idx));
        tile.setAttribute(
          'aria-label',
          tokId
            ? `Letter ${letter} placed in box ${idx + 1}`
            : `Blank letter box ${idx + 1}`,
        );
      });

      // Update tray token visibility & selected highlight
      tokenEls.forEach((btn, tokId) => {
        const isUsed = placedTokenIds.has(tokId);
        btn.classList.toggle('is-used', isUsed);
        btn.classList.toggle('is-selected', selectedTokenId === tokId && !isUsed);
        btn.disabled = finished || isUsed;
      });

      const allFilled = filledCount === totalMissing;
      checkBtn.disabled = finished || !allFilled;
      checkBtn.classList.toggle('ready-pulse', !finished && allFilled);
      hintBtn.disabled = finished || lockedSlots.size === totalMissing;
    }

    function placeTokenInSlot(tokenId: string, slotIndex: number): void {
      if (finished || lockedSlots.has(slotIndex)) return;

      // Remove this token if it was previously in another slot
      for (const [k, v] of placements.entries()) {
        if (v === tokenId && !lockedSlots.has(k)) {
          placements.delete(k);
        }
      }

      placements.set(slotIndex, tokenId);
      selectedTokenId = null;

      const tile = slotEls.get(slotIndex);
      if (tile) {
        tile.classList.remove('drop-bounce', 'is-wrong');
        void tile.offsetWidth;
        tile.classList.add('drop-bounce');
        const rect = tile.getBoundingClientRect();
        burstMiniSparkle(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }

      ctx.playTone('snap');
      const letter = tokenById.get(tokenId);
      if (letter) ctx.speak(letter);

      banner.className = 'alpha-banner';
      banner.textContent = '';
      syncUI();
    }

    function giveOneHint(): void {
      if (finished) return;
      const targetIdx = data.missingIndices.find((idx) => {
        if (lockedSlots.has(idx)) return false;
        const tokId = placements.get(idx);
        return !tokId || tokenById.get(tokId) !== data.letters[idx];
      });
      if (targetIdx === undefined) return;

      const neededLetter = data.letters[targetIdx];
      const matchingTok = data.trayLetters.find((t) => {
        if (t.letter !== neededLetter) return false;
        // Make sure we aren't stealing from an already locked slot
        for (const [k, v] of placements.entries()) {
          if (v === t.id && lockedSlots.has(k)) return false;
        }
        return true;
      });
      if (!matchingTok) return;

      placeTokenInSlot(matchingTok.id, targetIdx);
      lockedSlots.add(targetIdx);
      slotEls.get(targetIdx)?.classList.add('is-correct');
      banner.className = 'alpha-banner is-info';
      banner.textContent = `💡 Hint! "${neededLetter}" goes right there!`;
      ctx.speak(`Hint! ${neededLetter} goes right there!`);
      syncUI();
    }

    function checkBoard(): void {
      if (finished) return;

      const wrongSlots: number[] = [];
      data.missingIndices.forEach((idx) => {
        if (lockedSlots.has(idx)) return;
        const tokId = placements.get(idx);
        const placedLetter = tokId ? tokenById.get(tokId) : '';
        if (placedLetter === data.letters[idx]) {
          lockedSlots.add(idx);
          const el = slotEls.get(idx);
          el?.classList.remove('is-wrong');
          el?.classList.add('is-correct');
        } else {
          wrongSlots.push(idx);
        }
      });

      if (wrongSlots.length === 0) {
        triggerWin();
        return;
      }

      // Some letters are in the wrong spot!
      hadMistake = true;
      hearts = Math.max(0, hearts - 1);
      board.classList.remove('board-shake');
      void board.offsetWidth;
      board.classList.add('board-shake');

      wrongSlots.forEach((idx) => {
        const el = slotEls.get(idx);
        el?.classList.remove('is-wrong');
        void el?.offsetWidth;
        el?.classList.add('is-wrong');
      });

      if (hearts <= 0) {
        triggerLose(wrongSlots);
      } else {
        ctx.playTone('wrong');
        banner.className = 'alpha-banner is-retry';
        banner.textContent = `Oops! ${wrongSlots.length} letter${wrongSlots.length > 1 ? 's' : ''} jumped back — try again! (${hearts} ❤️ left)`;
        ctx.speak(`Oops! ${wrongSlots.length} ${wrongSlots.length > 1 ? 'letters are' : 'letter is'} in the wrong spot. Try again!`);
        renderHearts();

        // Pop wrong letters cleanly back down to the tray after a brief visual flash
        window.setTimeout(() => {
          wrongSlots.forEach((idx) => {
            placements.delete(idx);
            slotEls.get(idx)?.classList.remove('is-wrong');
          });
          syncUI();
        }, 720);
      }
    }

    function triggerWin(): void {
      finished = true;
      const starsEarned = hadMistake ? 2 : 3;

      // Celebratory rainbow wave across every A–Z tile!
      board.querySelectorAll<HTMLElement>('.alpha-tile').forEach((tile, i) => {
        tile.style.animationDelay = `${i * 0.035}s`;
        tile.classList.add('win-wave');
      });

      burstVictoryEffect();
      ctx.playTone('win');

      banner.className = 'alpha-banner is-win';
      banner.textContent = `🎉 You Won! Every letter is in the right spot! (+${starsEarned} ⭐)`;
      ctx.speak(`Hooray! You completed the alphabet and earned ${starsEarned} stars!`);

      trayBox.style.display = 'none';
      actionRow.style.display = 'none';
      syncUI();

      ctx.reportCustomResult?.({
        won: true,
        solvedCount: 1,
        starsEarned,
      });
    }

    function triggerLose(missedSlots: number[]): void {
      finished = true;

      burstOopsEffect();
      ctx.playTone('lose');

      // Reveal the correct missing letters glowing softly in gold!
      missedSlots.forEach((idx) => {
        const el = slotEls.get(idx);
        if (!el) return;
        const charSpan = el.querySelector('.alpha-char') as HTMLElement;
        charSpan.textContent = data.letters[idx];
        el.classList.remove('is-wrong');
        el.classList.add('is-revealed');
      });

      banner.className = 'alpha-banner is-lose';
      banner.textContent = '☁️ Nice try! Look at the glowing gold letters, then try another board!';
      ctx.speak('Nice try! Look at the golden letters to learn them, then try another board!');

      trayBox.style.display = 'none';
      actionRow.style.display = 'none';
      renderHearts();

      ctx.reportCustomResult?.({
        won: false,
        solvedCount: 0,
        starsEarned: 0,
      });
    }

    function swapOrMoveSlot(fromSlot: number, toSlot: number): void {
      if (finished || fromSlot === toSlot || lockedSlots.has(fromSlot) || lockedSlots.has(toSlot)) {
        return;
      }
      const movingToken = placements.get(fromSlot);
      if (!movingToken) return;
      const targetToken = placements.get(toSlot);

      placements.set(toSlot, movingToken);
      if (targetToken) {
        placements.set(fromSlot, targetToken);
      } else {
        placements.delete(fromSlot);
      }

      const tile = slotEls.get(toSlot);
      if (tile) {
        tile.classList.remove('drop-bounce', 'is-wrong');
        void tile.offsetWidth;
        tile.classList.add('drop-bounce');
        const rect = tile.getBoundingClientRect();
        burstMiniSparkle(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }

      ctx.playTone('snap');
      const movedLetter = tokenById.get(movingToken);
      if (movedLetter) ctx.speak(movedLetter);
      banner.className = 'alpha-banner';
      banner.textContent = '';
      syncUI();
    }

    /** Allows dragging a placed (unlocked) letter back to the tray OR swapping it with another box! */
    function attachSlotInteraction(tile: HTMLButtonElement, slotIndex: number): void {
      tile.addEventListener('pointerdown', (startEvent) => {
        if (finished || lockedSlots.has(slotIndex)) return;
        if (startEvent.pointerType === 'mouse' && startEvent.button !== 0) return;

        const existingTokenId = placements.get(slotIndex);

        // If slot is empty, just handle tap-to-place when a tray letter is selected
        if (!existingTokenId) {
          if (selectedTokenId) {
            startEvent.preventDefault();
            placeTokenInSlot(selectedTokenId, slotIndex);
          }
          return;
        }

        // Slot has an unlocked placed letter -> allow dragging back to tray or swapping with another box!
        startEvent.preventDefault();
        const letter = tokenById.get(existingTokenId) ?? '';
        const startX = startEvent.clientX;
        const startY = startEvent.clientY;
        let dragging = false;
        let ghost: HTMLDivElement | null = null;
        let hoveredSlot: number | null = null;

        const clearHover = () => {
          if (hoveredSlot !== null) {
            slotEls.get(hoveredSlot)?.classList.remove('is-drop-hover');
            hoveredSlot = null;
          }
          trayBox.classList.remove('is-return-hover');
        };

        const findDropSlot = (clientX: number, clientY: number): number | null => {
          for (const [idx, el] of slotEls.entries()) {
            if (lockedSlots.has(idx) || idx === slotIndex) continue;
            const r = el.getBoundingClientRect();
            const pad = 10;
            if (
              clientX >= r.left - pad &&
              clientX <= r.right + pad &&
              clientY >= r.top - pad &&
              clientY <= r.bottom + pad
            ) {
              return idx;
            }
          }
          return null;
        };

        const onMove = (moveEvent: PointerEvent) => {
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;

          if (!dragging && Math.hypot(dx, dy) > 8) {
            dragging = true;
            selectedTokenId = null;
            tile.classList.add('is-dragging-source');
            ghost = document.createElement('div');
            ghost.className = 'alpha-drag-ghost';
            ghost.textContent = letter;
            document.body.appendChild(ghost);
            ctx.playTone('tap');
          }

          if (dragging && ghost) {
            ghost.style.left = `${moveEvent.clientX}px`;
            ghost.style.top = `${moveEvent.clientY}px`;
            const target = findDropSlot(moveEvent.clientX, moveEvent.clientY);
            if (target !== hoveredSlot) {
              clearHover();
              hoveredSlot = target;
              if (target !== null) {
                slotEls.get(target)?.classList.add('is-drop-hover');
              }
            }
            trayBox.classList.toggle('is-return-hover', target === null);
          }
        };

        const onEnd = (endEvent: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onEnd);
          window.removeEventListener('pointercancel', onEnd);

          tile.classList.remove('is-dragging-source');
          ghost?.remove();

          if (dragging) {
            const target = findDropSlot(endEvent.clientX, endEvent.clientY);
            clearHover();
            if (target !== null) {
              swapOrMoveSlot(slotIndex, target);
            } else {
              // Dropped on tray or outside -> return cleanly back to the tray!
              placements.delete(slotIndex);
              ctx.playTone('pop');
              syncUI();
            }
          } else {
            // Simple tap: if a tray letter is selected, replace; otherwise return to tray!
            if (selectedTokenId) {
              placeTokenInSlot(selectedTokenId, slotIndex);
            } else {
              placements.delete(slotIndex);
              ctx.playTone('pop');
              syncUI();
            }
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onEnd);
        window.addEventListener('pointercancel', onEnd);
      });
    }

    /** Pointer-based drag & drop (works identically for mouse & touch tablets!) */
    function attachPointerDrag(btn: HTMLButtonElement, tokenId: string, letter: string): void {
      btn.addEventListener('pointerdown', (startEvent) => {
        if (finished || btn.disabled) return;
        // Only primary mouse button or touch/pen
        if (startEvent.pointerType === 'mouse' && startEvent.button !== 0) return;

        startEvent.preventDefault();
        const startX = startEvent.clientX;
        const startY = startEvent.clientY;
        let dragging = false;
        let ghost: HTMLDivElement | null = null;
        let hoveredSlot: number | null = null;

        const clearHover = () => {
          if (hoveredSlot !== null) {
            slotEls.get(hoveredSlot)?.classList.remove('is-drop-hover');
            hoveredSlot = null;
          }
        };

        const findDropSlot = (clientX: number, clientY: number): number | null => {
          for (const [idx, el] of slotEls.entries()) {
            if (lockedSlots.has(idx)) continue;
            const r = el.getBoundingClientRect();
            const pad = 10;
            if (
              clientX >= r.left - pad &&
              clientX <= r.right + pad &&
              clientY >= r.top - pad &&
              clientY <= r.bottom + pad
            ) {
              return idx;
            }
          }
          return null;
        };

        const onMove = (moveEvent: PointerEvent) => {
          const dx = moveEvent.clientX - startX;
          const dy = moveEvent.clientY - startY;

          if (!dragging && Math.hypot(dx, dy) > 8) {
            dragging = true;
            btn.classList.add('is-dragging-source');
            ghost = document.createElement('div');
            ghost.className = 'alpha-drag-ghost';
            ghost.textContent = letter;
            document.body.appendChild(ghost);
            ctx.playTone('tap');
          }

          if (dragging && ghost) {
            ghost.style.left = `${moveEvent.clientX}px`;
            ghost.style.top = `${moveEvent.clientY}px`;
            const target = findDropSlot(moveEvent.clientX, moveEvent.clientY);
            if (target !== hoveredSlot) {
              clearHover();
              hoveredSlot = target;
              if (target !== null) {
                slotEls.get(target)?.classList.add('is-drop-hover');
              }
            }
          }
        };

        const onEnd = (endEvent: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onEnd);
          window.removeEventListener('pointercancel', onEnd);

          btn.classList.remove('is-dragging-source');
          ghost?.remove();

          if (dragging) {
            const target = findDropSlot(endEvent.clientX, endEvent.clientY);
            clearHover();
            if (target !== null) {
              placeTokenInSlot(tokenId, target);
            }
          } else {
            // Simple tap toggles selection for tap-to-place accessibility!
            selectedTokenId = selectedTokenId === tokenId ? null : tokenId;
            ctx.playTone('tap');
            if (selectedTokenId) ctx.speak(letter);
            syncUI();
          }
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onEnd);
        window.addEventListener('pointercancel', onEnd);
      });
    }

    syncUI();
  },
};
