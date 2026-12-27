import { shuffle } from '../../core/random';
import type { ChoiceOption, GameModule } from '../../core/types';
import {
  burstMiniSparkle,
  burstOopsEffect,
  burstVictoryEffect,
} from '../../ui/confetti';

export type NumberOrderMode = 'before' | 'after' | 'between';

export interface NumberOrderRow {
  slots: Array<number | null>; // null = draggable '?' drop box
  answer: number;
}

export interface NumberOrderBoardData {
  mode: NumberOrderMode;
  rows: NumberOrderRow[];
  /** Shuffled draggable tray tokens (exact 4 answers for the 4 rows) */
  trayItems: Array<{ id: string; value: number }>;
  maxHearts: number;
}

export const ROWS_PER_BOARD = 4;

export function generateNumberOrderBoard(mode: NumberOrderMode): NumberOrderBoardData {
  // Build full pool of valid anchors so every single answer is unique and strictly inside 1..20!
  let validAnswers: number[];
  if (mode === 'before') {
    // anchors 2..20 -> answers 1..19
    validAnswers = Array.from({ length: 19 }, (_, i) => i + 1);
  } else if (mode === 'after') {
    // anchors 1..19 -> answers 2..20
    validAnswers = Array.from({ length: 19 }, (_, i) => i + 2);
  } else {
    // left 1..18, right 3..20 -> middle answers 2..19
    validAnswers = Array.from({ length: 18 }, (_, i) => i + 2);
  }

  const chosenAnswers = shuffle(validAnswers).slice(0, ROWS_PER_BOARD);

  const rows: NumberOrderRow[] = chosenAnswers.map((answer) => {
    if (mode === 'before') {
      return { slots: [null, answer + 1], answer };
    }
    if (mode === 'after') {
      return { slots: [answer - 1, null], answer };
    }
    return { slots: [answer - 1, null, answer + 1], answer };
  });

  const trayItems = shuffle(chosenAnswers).map((value, idx) => ({
    id: `num-${value}-${idx}`,
    value,
  }));

  return {
    mode,
    rows,
    trayItems,
    maxHearts: 3,
  };
}

function createNumberOrderGame(config: {
  id: string;
  mode: NumberOrderMode;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: string;
  accent: string;
}): GameModule<NumberOrderBoardData, number> {
  return {
    id: config.id,
    category: 'math',
    title: config.title,
    shortTitle: config.shortTitle,
    subtitle: config.subtitle,
    icon: config.icon,
    accent: config.accent,
    badge: 'DRAG & DROP',
    customMode: true,

    generateQuestion() {
      const data = generateNumberOrderBoard(config.mode);
      const firstAns = data.rows[0].answer;
      const options: ChoiceOption<number>[] = data.trayItems.map((t) => ({
        value: t.value,
        label: String(t.value),
        ariaLabel: String(t.value),
      }));

      const promptMap: Record<NumberOrderMode, { prompt: string; spoken: string; hint: string }> = {
        before: {
          prompt: 'Fill in what comes BEFORE! (1–20)',
          spoken: 'Drag the 4 numbers into the boxes that come right before each number!',
          hint: 'Count down one step from each number on the right!',
        },
        after: {
          prompt: 'Fill in what comes AFTER! (1–20)',
          spoken: 'Drag the 4 numbers into the boxes that come right after each number!',
          hint: 'Count up one step from each number on the left!',
        },
        between: {
          prompt: 'Fill in what comes BETWEEN! (1–20)',
          spoken: 'Drag the 4 numbers into the middle boxes between each pair!',
          hint: 'Count forward from the left number to find the middle one!',
        },
      };

      return {
        promptText: promptMap[config.mode].prompt,
        spokenPrompt: promptMap[config.mode].spoken,
        hintText: promptMap[config.mode].hint,
        data,
        correctAnswer: firstAns,
        options,
      };
    },

    renderStage(container, data, ctx) {
      // rowIndex -> tray tokenId
      const placements = new Map<number, string>();
      const lockedRows = new Set<number>();
      const tokenById = new Map(data.trayItems.map((t) => [t.id, t.value]));

      let hearts = data.maxHearts;
      let finished = false;
      let hadMistake = false;
      let selectedTokenId: string | null = null;

      const wrapper = document.createElement('div');
      wrapper.className = 'alpha-game';

      // Status row
      const statusRow = document.createElement('div');
      statusRow.className = 'alpha-status';

      const heartsEl = document.createElement('div');
      heartsEl.className = 'alpha-hearts';
      heartsEl.setAttribute('aria-label', 'Hearts left');

      const progressPill = document.createElement('div');
      progressPill.className = 'stage-tip';

      statusRow.append(heartsEl, progressPill);

      // 4-Row Puzzle Board
      const board = document.createElement('div');
      board.className = `order-board mode-${data.mode}`;

      const slotEls = new Map<number, HTMLButtonElement>();
      const rowEls: HTMLDivElement[] = [];

      data.rows.forEach((rowData, rowIdx) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'order-board-row';
        rowEl.style.animationDelay = `${rowIdx * 0.05}s`;

        rowData.slots.forEach((val, slotIdx) => {
          if (slotIdx > 0) {
            const arrow = document.createElement('span');
            arrow.className = 'order-mini-arrow';
            arrow.textContent = '➜';
            arrow.setAttribute('aria-hidden', 'true');
            rowEl.appendChild(arrow);
          }

          if (val === null) {
            const slot = document.createElement('button');
            slot.type = 'button';
            slot.className = 'order-mini-tile is-missing';
            slot.textContent = '?';
            slot.setAttribute('aria-label', `Missing number slot ${rowIdx + 1}`);
            slotEls.set(rowIdx, slot);
            attachSlotInteraction(slot, rowIdx);
            rowEl.appendChild(slot);
          } else {
            const box = document.createElement('div');
            box.className = 'order-mini-tile';
            box.textContent = String(val);
            rowEl.appendChild(box);
          }
        });

        rowEls.push(rowEl);
        board.appendChild(rowEl);
      });

      // Draggable 4-Number Tray
      const trayBox = document.createElement('div');
      trayBox.className = 'alpha-tray-wrap';

      const trayTitle = document.createElement('div');
      trayTitle.className = 'alpha-tray-title';
      trayTitle.textContent = '🧲 Drag all 4 numbers to the boxes — drag back or swap anytime!';

      const tray = document.createElement('div');
      tray.className = 'alpha-tray';

      const tokenEls = new Map<string, HTMLButtonElement>();
      data.trayItems.forEach((tok) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'alpha-drag-tile order-drag-tile';
        btn.textContent = String(tok.value);
        btn.setAttribute('aria-label', `Number ${tok.value}`);
        attachTrayDrag(btn, tok.id, tok.value);
        tray.appendChild(btn);
        tokenEls.set(tok.id, btn);
      });

      trayBox.append(trayTitle, tray);

      // Banner
      const banner = document.createElement('div');
      banner.className = 'alpha-banner';
      banner.setAttribute('aria-live', 'polite');

      // Actions
      const actionRow = document.createElement('div');
      actionRow.className = 'action-row';

      const hintBtn = document.createElement('button');
      hintBtn.type = 'button';
      hintBtn.className = 'secondary-btn';
      hintBtn.textContent = '💡 Help Me Place One';
      hintBtn.addEventListener('click', giveOneHint);

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'primary-btn alpha-check-btn';
      checkBtn.textContent = '✨ Check My Answers!';
      checkBtn.addEventListener('click', checkBoard);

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
        const usedIds = new Set(placements.values());
        progressPill.textContent = `Placed: ${placements.size} / ${data.rows.length}`;

        slotEls.forEach((slot, rowIdx) => {
          const tokId = placements.get(rowIdx);
          const val = tokId ? tokenById.get(tokId) : undefined;
          slot.textContent = val !== undefined ? String(val) : '?';
          slot.classList.toggle('is-filled', val !== undefined);
          slot.classList.toggle('is-missing', val === undefined && !finished);
          slot.classList.toggle('is-locked', lockedRows.has(rowIdx));
        });

        tokenEls.forEach((btn, tokId) => {
          const isUsed = usedIds.has(tokId);
          btn.classList.toggle('is-used', isUsed);
          btn.classList.toggle('is-selected', selectedTokenId === tokId && !isUsed);
          btn.disabled = finished || isUsed;
        });

        const allFilled = placements.size === data.rows.length;
        checkBtn.disabled = finished || !allFilled;
        checkBtn.classList.toggle('ready-pulse', !finished && allFilled);
        hintBtn.disabled = finished || lockedRows.size === data.rows.length;
      }

      function placeTokenInRow(tokenId: string, rowIdx: number): void {
        if (finished || lockedRows.has(rowIdx)) return;

        for (const [r, t] of placements.entries()) {
          if (t === tokenId && !lockedRows.has(r)) {
            placements.delete(r);
          }
        }

        placements.set(rowIdx, tokenId);
        selectedTokenId = null;

        const slot = slotEls.get(rowIdx);
        if (slot) {
          slot.classList.remove('drop-bounce', 'is-wrong');
          void slot.offsetWidth;
          slot.classList.add('drop-bounce');
          const r = slot.getBoundingClientRect();
          burstMiniSparkle(r.left + r.width / 2, r.top + r.height / 2);
        }

        ctx.playTone('snap');
        const val = tokenById.get(tokenId);
        if (val !== undefined) ctx.speak(String(val));
        banner.className = 'alpha-banner';
        banner.textContent = '';
        syncUI();
      }

      function swapOrMoveRow(fromRow: number, toRow: number): void {
        if (finished || fromRow === toRow || lockedRows.has(fromRow) || lockedRows.has(toRow)) return;
        const moving = placements.get(fromRow);
        if (!moving) return;
        const target = placements.get(toRow);

        placements.set(toRow, moving);
        if (target) {
          placements.set(fromRow, target);
        } else {
          placements.delete(fromRow);
        }

        const slot = slotEls.get(toRow);
        if (slot) {
          slot.classList.remove('drop-bounce', 'is-wrong');
          void slot.offsetWidth;
          slot.classList.add('drop-bounce');
          const r = slot.getBoundingClientRect();
          burstMiniSparkle(r.left + r.width / 2, r.top + r.height / 2);
        }

        ctx.playTone('snap');
        const val = tokenById.get(moving);
        if (val !== undefined) ctx.speak(String(val));
        banner.className = 'alpha-banner';
        banner.textContent = '';
        syncUI();
      }

      function giveOneHint(): void {
        if (finished) return;
        const targetRow = data.rows.findIndex((row, idx) => {
          if (lockedRows.has(idx)) return false;
          const tokId = placements.get(idx);
          return !tokId || tokenById.get(tokId) !== row.answer;
        });
        if (targetRow === -1) return;

        const needed = data.rows[targetRow].answer;
        const matchingTok = data.trayItems.find((t) => {
          if (t.value !== needed) return false;
          for (const [r, tid] of placements.entries()) {
            if (tid === t.id && lockedRows.has(r)) return false;
          }
          return true;
        });
        if (!matchingTok) return;

        placeTokenInRow(matchingTok.id, targetRow);
        lockedRows.add(targetRow);
        slotEls.get(targetRow)?.classList.add('is-correct');
        banner.className = 'alpha-banner is-info';
        banner.textContent = `💡 Hint! ${needed} goes right there!`;
        ctx.speak(`Hint! ${needed} goes right there!`);
        syncUI();
      }

      function checkBoard(): void {
        if (finished) return;

        const wrongRows: number[] = [];
        data.rows.forEach((row, idx) => {
          if (lockedRows.has(idx)) return;
          const tokId = placements.get(idx);
          const placedVal = tokId ? tokenById.get(tokId) : undefined;
          if (placedVal === row.answer) {
            lockedRows.add(idx);
            const el = slotEls.get(idx);
            el?.classList.remove('is-wrong', 'is-missing');
            el?.classList.add('is-correct');
          } else {
            wrongRows.push(idx);
          }
        });

        if (wrongRows.length === 0) {
          triggerWin();
          return;
        }

        hadMistake = true;
        hearts = Math.max(0, hearts - 1);
        board.classList.remove('board-shake');
        void board.offsetWidth;
        board.classList.add('board-shake');

        wrongRows.forEach((idx) => {
          const el = slotEls.get(idx);
          el?.classList.remove('is-wrong');
          void el?.offsetWidth;
          el?.classList.add('is-wrong');
        });

        if (hearts <= 0) {
          triggerLose(wrongRows);
        } else {
          ctx.playTone('wrong');
          banner.className = 'alpha-banner is-retry';
          banner.textContent = `Oops! ${wrongRows.length} number${wrongRows.length > 1 ? 's' : ''} jumped back — try again! (${hearts} ❤️ left)`;
          ctx.speak(`Oops! ${wrongRows.length} ${wrongRows.length > 1 ? 'numbers are' : 'number is'} in the wrong box. Try again!`);
          renderHearts();

          window.setTimeout(() => {
            wrongRows.forEach((idx) => {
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

        rowEls.forEach((rowEl, i) => {
          rowEl.style.animationDelay = `${i * 0.08}s`;
          rowEl.classList.add('win-wave');
        });

        burstVictoryEffect();
        ctx.playTone('win');

        banner.className = 'alpha-banner is-win';
        banner.textContent = `🎉 You Won! All 4 boxes are right! (+${starsEarned} ⭐)`;
        ctx.speak(`Hooray! All four answers are correct! You earned ${starsEarned} stars!`);

        trayBox.style.display = 'none';
        actionRow.style.display = 'none';
        syncUI();

        ctx.reportCustomResult?.({
          won: true,
          solvedCount: data.rows.length,
          starsEarned,
        });
      }

      function triggerLose(missedRows: number[]): void {
        finished = true;
        burstOopsEffect();
        ctx.playTone('lose');

        missedRows.forEach((idx) => {
          const el = slotEls.get(idx);
          if (!el) return;
          el.textContent = String(data.rows[idx].answer);
          el.classList.remove('is-wrong', 'is-missing');
          el.classList.add('is-revealed');
        });

        banner.className = 'alpha-banner is-lose';
        banner.textContent = '☁️ Nice try! Look at the gold numbers, then try another board!';
        ctx.speak('Nice try! Look at the golden numbers to learn them, then try another board!');

        trayBox.style.display = 'none';
        actionRow.style.display = 'none';
        renderHearts();

        ctx.reportCustomResult?.({
          won: false,
          solvedCount: lockedRows.size,
          starsEarned: 0,
        });
      }

      function findDropRow(cx: number, cy: number, excludeRow?: number): number | null {
        for (const [idx, el] of slotEls.entries()) {
          if (lockedRows.has(idx) || idx === excludeRow) continue;
          const r = el.getBoundingClientRect();
          const pad = 12;
          if (cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad) {
            return idx;
          }
        }
        return null;
      }

      function attachSlotInteraction(slot: HTMLButtonElement, rowIdx: number): void {
        slot.addEventListener('pointerdown', (startEv) => {
          if (finished || lockedRows.has(rowIdx)) return;
          if (startEv.pointerType === 'mouse' && startEv.button !== 0) return;

          const existingToken = placements.get(rowIdx);
          if (!existingToken) {
            if (selectedTokenId) {
              startEv.preventDefault();
              placeTokenInRow(selectedTokenId, rowIdx);
            }
            return;
          }

          startEv.preventDefault();
          const val = tokenById.get(existingToken);
          const startX = startEv.clientX;
          const startY = startEv.clientY;
          let dragging = false;
          let ghost: HTMLDivElement | null = null;
          let hoveredRow: number | null = null;

          const clearHover = () => {
            if (hoveredRow !== null) {
              slotEls.get(hoveredRow)?.classList.remove('is-drop-hover');
              hoveredRow = null;
            }
            trayBox.classList.remove('is-return-hover');
          };

          const onMove = (moveEv: PointerEvent) => {
            if (!dragging && Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY) > 8) {
              dragging = true;
              selectedTokenId = null;
              slot.classList.add('is-dragging-source');
              ghost = document.createElement('div');
              ghost.className = 'alpha-drag-ghost';
              ghost.textContent = String(val ?? '');
              document.body.appendChild(ghost);
              ctx.playTone('tap');
            }
            if (dragging && ghost) {
              ghost.style.left = `${moveEv.clientX}px`;
              ghost.style.top = `${moveEv.clientY}px`;
              const target = findDropRow(moveEv.clientX, moveEv.clientY, rowIdx);
              if (target !== hoveredRow) {
                clearHover();
                hoveredRow = target;
                if (target !== null) slotEls.get(target)?.classList.add('is-drop-hover');
              }
              trayBox.classList.toggle('is-return-hover', target === null);
            }
          };

          const onEnd = (endEv: PointerEvent) => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);

            slot.classList.remove('is-dragging-source');
            ghost?.remove();

            if (dragging) {
              const target = findDropRow(endEv.clientX, endEv.clientY, rowIdx);
              clearHover();
              if (target !== null) {
                swapOrMoveRow(rowIdx, target);
              } else {
                placements.delete(rowIdx);
                ctx.playTone('pop');
                syncUI();
              }
            } else if (selectedTokenId) {
              placeTokenInRow(selectedTokenId, rowIdx);
            } else {
              placements.delete(rowIdx);
              ctx.playTone('pop');
              syncUI();
            }
          };

          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onEnd);
          window.addEventListener('pointercancel', onEnd);
        });
      }

      function attachTrayDrag(btn: HTMLButtonElement, tokenId: string, val: number): void {
        btn.addEventListener('pointerdown', (startEv) => {
          if (finished || btn.disabled) return;
          if (startEv.pointerType === 'mouse' && startEv.button !== 0) return;

          startEv.preventDefault();
          const startX = startEv.clientX;
          const startY = startEv.clientY;
          let dragging = false;
          let ghost: HTMLDivElement | null = null;
          let hoveredRow: number | null = null;

          const clearHover = () => {
            if (hoveredRow !== null) {
              slotEls.get(hoveredRow)?.classList.remove('is-drop-hover');
              hoveredRow = null;
            }
          };

          const onMove = (moveEv: PointerEvent) => {
            if (!dragging && Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY) > 8) {
              dragging = true;
              btn.classList.add('is-dragging-source');
              ghost = document.createElement('div');
              ghost.className = 'alpha-drag-ghost';
              ghost.textContent = String(val);
              document.body.appendChild(ghost);
              ctx.playTone('tap');
            }
            if (dragging && ghost) {
              ghost.style.left = `${moveEv.clientX}px`;
              ghost.style.top = `${moveEv.clientY}px`;
              const target = findDropRow(moveEv.clientX, moveEv.clientY);
              if (target !== hoveredRow) {
                clearHover();
                hoveredRow = target;
                if (target !== null) slotEls.get(target)?.classList.add('is-drop-hover');
              }
            }
          };

          const onEnd = (endEv: PointerEvent) => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);

            btn.classList.remove('is-dragging-source');
            ghost?.remove();

            if (dragging) {
              const target = findDropRow(endEv.clientX, endEv.clientY);
              clearHover();
              if (target !== null) {
                placeTokenInRow(tokenId, target);
              }
            } else {
              selectedTokenId = selectedTokenId === tokenId ? null : tokenId;
              ctx.playTone('tap');
              if (selectedTokenId) ctx.speak(String(val));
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
}

export const beforeGame = createNumberOrderGame({
  id: 'num-before',
  mode: 'before',
  title: 'What Comes Before?',
  shortTitle: 'Comes Before',
  subtitle: '4-row drag puzzle (1–20)',
  icon: '⬅️',
  accent: '#ff8f5c',
});

export const afterGame = createNumberOrderGame({
  id: 'num-after',
  mode: 'after',
  title: 'What Comes After?',
  shortTitle: 'Comes After',
  subtitle: '4-row drag puzzle (1–20)',
  icon: '➡️',
  accent: '#46b6ee',
});

export const betweenGame = createNumberOrderGame({
  id: 'num-between',
  mode: 'between',
  title: 'What Comes Between?',
  shortTitle: 'Comes Between',
  subtitle: '4-row drag puzzle (1–20)',
  icon: '↔️',
  accent: '#54c99b',
});

export const NUMBER_ORDER_GAMES: readonly GameModule<NumberOrderBoardData, number>[] = [
  beforeGame,
  afterGame,
  betweenGame,
];
