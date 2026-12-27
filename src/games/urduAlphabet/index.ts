import { shuffle } from '../../core/random';
import type { ChoiceOption, DifficultyConfig, GameModule } from '../../core/types';
import {
  burstMiniSparkle,
  burstOopsEffect,
  burstVictoryEffect,
} from '../../ui/confetti';

export interface UrduHarf {
  glyph: string;
  name: string;
  spoken: string;
}

/** Standard Urdu Qaida sequence strictly from Alif (ا) up to Zal (ذ) */
export const URDU_HARUF_UP_TO_ZAL: readonly UrduHarf[] = [
  { glyph: 'ا', name: 'Alif', spoken: 'Alif' },
  { glyph: 'ب', name: 'Be', spoken: 'Bay' },
  { glyph: 'پ', name: 'Pe', spoken: 'Pay' },
  { glyph: 'ت', name: 'Te', spoken: 'Tay' },
  { glyph: 'ٹ', name: 'Ṭe', spoken: 'Ttay' },
  { glyph: 'ث', name: 'Se', spoken: 'Say' },
  { glyph: 'ج', name: 'Jeem', spoken: 'Jeem' },
  { glyph: 'چ', name: 'Che', spoken: 'Chay' },
  { glyph: 'ح', name: 'He', spoken: 'Hay' },
  { glyph: 'خ', name: 'Khe', spoken: 'Khay' },
  { glyph: 'د', name: 'Dal', spoken: 'Daal' },
  { glyph: 'ڈ', name: 'Ḍal', spoken: 'Ddaal' },
  { glyph: 'ذ', name: 'Zal', spoken: 'Zaal' },
];

const TILE_COLORS = ['blue', 'green', 'orange', 'purple', 'red', 'yellow'] as const;

export interface UrduPuzzleData {
  haruf: UrduHarf[];
  missingIndices: number[];
  trayItems: Array<{ id: string; harf: UrduHarf }>;
  maxHearts: number;
}

export function generateUrduHarufPuzzle(difficulty: DifficultyConfig): UrduPuzzleData {
  const haruf = [...URDU_HARUF_UP_TO_ZAL];
  // Strictly stay within ا → ذ (13 letters). Keep ا (index 0) visible as the anchor!
  const missingCount = difficulty.level === 1 ? 4 : difficulty.level === 2 ? 6 : 8;
  const candidates = haruf.map((_, idx) => idx).filter((idx) => idx > 0);

  const missingIndices = shuffle(candidates)
    .slice(0, Math.min(missingCount, candidates.length))
    .sort((a, b) => a - b);

  const trayItems = shuffle(missingIndices.map((idx) => haruf[idx])).map((item, idx) => ({
    id: `urdu-${item.glyph}-${idx}`,
    harf: item,
  }));

  return {
    haruf,
    missingIndices,
    trayItems,
    maxHearts: 3,
  };
}

export const urduHarufGame: GameModule<UrduPuzzleData, string> = {
  id: 'urdu-haruf',
  category: 'words',
  title: 'Missing Urdu Haruf',
  shortTitle: 'Urdu Haruf (ا–ذ)',
  subtitle: 'Drag haruf from Alif to Zal',
  icon: 'ذ',
  accent: '#42b8a5',
  badge: 'URDU',
  customMode: true,

  generateQuestion(difficulty) {
    const data = generateUrduHarufPuzzle(difficulty);
    const firstMissing = data.haruf[data.missingIndices[0]]?.glyph ?? 'ا';
    const options: ChoiceOption<string>[] = [
      { value: firstMissing, label: firstMissing },
      { value: firstMissing === 'ا' ? 'ب' : 'ا', label: firstMissing === 'ا' ? 'ب' : 'ا' },
    ];

    return {
      promptText: 'Fill in the missing Urdu Haruf (ا → ذ)',
      spokenPrompt: 'Drag the missing Urdu letters from Alif to Zal into the blank boxes! Remember, Urdu goes from right to left.',
      hintText: 'Read from right to left: Alif, Bay, Pay, Tay, Ttay, Say, Jeem, Chay, Hay, Khay, Daal, Ddaal, Zaal!',
      data,
      correctAnswer: firstMissing,
      options,
    };
  },

  renderStage(container, data, ctx) {
    const missingSet = new Set(data.missingIndices);
    const placements = new Map<number, string>();
    const lockedSlots = new Set<number>();
    const tokenById = new Map(data.trayItems.map((t) => [t.id, t.harf]));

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

    const rtlPill = document.createElement('div');
    rtlPill.className = 'stage-tip';
    rtlPill.textContent = '⬅️ Right to Left (ا سے ذ)';

    const progressPill = document.createElement('div');
    progressPill.className = 'stage-tip';

    statusRow.append(heartsEl, rtlPill, progressPill);

    // RTL Urdu Haruf Board (flows right-to-left: ا → ب → ... → ذ!)
    const board = document.createElement('div');
    board.className = 'alpha-board is-urdu is-rtl';
    board.setAttribute('dir', 'rtl');

    const slotEls = new Map<number, HTMLButtonElement>();

    data.haruf.forEach((harf, idx) => {
      const color = TILE_COLORS[idx % TILE_COLORS.length];
      const isMissing = missingSet.has(idx);

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `alpha-tile color-${color}${isMissing ? ' is-blank' : ' is-given'}`;
      tile.dataset.index = String(idx);
      tile.style.animationDelay = `${idx * 0.04}s`;

      const lines = document.createElement('span');
      lines.className = 'alpha-lines';
      lines.setAttribute('aria-hidden', 'true');

      const charSpan = document.createElement('span');
      charSpan.className = 'alpha-char urdu-char';
      charSpan.textContent = isMissing ? '' : harf.glyph;

      const caption = document.createElement('small');
      caption.className = 'urdu-caption';
      caption.textContent = isMissing ? '' : harf.name;

      tile.append(lines, charSpan, caption);

      if (isMissing) {
        tile.setAttribute('aria-label', `Blank Urdu box ${idx + 1}`);
        slotEls.set(idx, tile);
        attachSlotInteraction(tile, idx);
      } else {
        tile.setAttribute('aria-label', `${harf.name} ${harf.glyph}`);
        tile.addEventListener('click', () => {
          ctx.playTone('tap');
          ctx.speak(harf.spoken);
        });
      }

      board.appendChild(tile);
    });

    // Draggable Haruf Tray
    const trayBox = document.createElement('div');
    trayBox.className = 'alpha-tray-wrap';

    const trayTitle = document.createElement('div');
    trayTitle.className = 'alpha-tray-title';
    trayTitle.textContent = '🧲 Drag haruf to boxes — drag back or swap anytime!';

    const tray = document.createElement('div');
    tray.className = 'alpha-tray is-rtl';
    tray.setAttribute('dir', 'rtl');

    const tokenEls = new Map<string, HTMLButtonElement>();
    data.trayItems.forEach((tok) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'alpha-drag-tile urdu-drag-tile';
      btn.dataset.tokenId = tok.id;
      btn.setAttribute('aria-label', `${tok.harf.name} ${tok.harf.glyph}`);

      const glyph = document.createElement('span');
      glyph.className = 'urdu-char';
      glyph.textContent = tok.harf.glyph;

      const label = document.createElement('small');
      label.className = 'urdu-drag-name';
      label.textContent = tok.harf.name;

      btn.append(glyph, label);
      attachPointerDrag(btn, tok.id, tok.harf);
      tray.appendChild(btn);
      tokenEls.set(tok.id, btn);
    });

    trayBox.append(trayTitle, tray);

    // Feedback banner
    const banner = document.createElement('div');
    banner.className = 'alpha-banner';
    banner.setAttribute('aria-live', 'polite');

    // Actions
    const actionRow = document.createElement('div');
    actionRow.className = 'action-row';

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'primary-btn alpha-check-btn';
    checkBtn.textContent = '✨ Check My Haruf!';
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

      slotEls.forEach((tile, idx) => {
        const charSpan = tile.querySelector('.alpha-char') as HTMLElement;
        const caption = tile.querySelector('.urdu-caption') as HTMLElement;
        const tokId = placements.get(idx);
        const harf = tokId ? tokenById.get(tokId) : undefined;

        charSpan.textContent = harf ? harf.glyph : '';
        caption.textContent = harf ? harf.name : '';
        tile.classList.toggle('is-filled', Boolean(harf));
        tile.classList.toggle('is-locked', lockedSlots.has(idx));
        tile.setAttribute(
          'aria-label',
          harf
            ? `${harf.name} placed in box ${idx + 1}`
            : `Blank Urdu box ${idx + 1}`,
        );
      });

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
        const r = tile.getBoundingClientRect();
        burstMiniSparkle(r.left + r.width / 2, r.top + r.height / 2);
      }

      ctx.playTone('snap');
      const harf = tokenById.get(tokenId);
      if (harf) ctx.speak(harf.spoken);

      banner.className = 'alpha-banner';
      banner.textContent = '';
      syncUI();
    }

    function giveOneHint(): void {
      if (finished) return;
      const targetIdx = data.missingIndices.find((idx) => {
        if (lockedSlots.has(idx)) return false;
        const tokId = placements.get(idx);
        return !tokId || tokenById.get(tokId)?.glyph !== data.haruf[idx].glyph;
      });
      if (targetIdx === undefined) return;

      const needed = data.haruf[targetIdx];
      const matchingTok = data.trayItems.find((t) => {
        if (t.harf.glyph !== needed.glyph) return false;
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
      banner.textContent = `💡 Hint! "${needed.glyph}" (${needed.name}) goes right there!`;
      ctx.speak(`Hint! ${needed.spoken} goes right there!`);
      syncUI();
    }

    function checkBoard(): void {
      if (finished) return;

      const wrongSlots: number[] = [];
      data.missingIndices.forEach((idx) => {
        if (lockedSlots.has(idx)) return;
        const tokId = placements.get(idx);
        const placed = tokId ? tokenById.get(tokId)?.glyph : '';
        if (placed === data.haruf[idx].glyph) {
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
        banner.textContent = `Oops! ${wrongSlots.length} harf jumped back — try again! (${hearts} ❤️ left)`;
        ctx.speak('Oops! Check the order from right to left and try again!');
        renderHearts();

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

      board.querySelectorAll<HTMLElement>('.alpha-tile').forEach((tile, i) => {
        tile.style.animationDelay = `${i * 0.05}s`;
        tile.classList.add('win-wave');
      });

      burstVictoryEffect();
      ctx.playTone('win');

      banner.className = 'alpha-banner is-win';
      banner.textContent = `🎉 Shabash! You completed Alif to Zal! (+${starsEarned} ⭐)`;
      ctx.speak(`Shabash! Wonderful job! You completed Alif to Zal and earned ${starsEarned} stars!`);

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

      missedSlots.forEach((idx) => {
        const el = slotEls.get(idx);
        if (!el) return;
        const charSpan = el.querySelector('.alpha-char') as HTMLElement;
        const caption = el.querySelector('.urdu-caption') as HTMLElement;
        charSpan.textContent = data.haruf[idx].glyph;
        caption.textContent = data.haruf[idx].name;
        el.classList.remove('is-wrong');
        el.classList.add('is-revealed');
      });

      banner.className = 'alpha-banner is-lose';
      banner.textContent = '☁️ Nice try! Look at the gold Urdu haruf (right → left), then try again!';
      ctx.speak('Nice try! Look at the golden Urdu letters and try another board!');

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
        const r = tile.getBoundingClientRect();
        burstMiniSparkle(r.left + r.width / 2, r.top + r.height / 2);
      }

      ctx.playTone('snap');
      const movedHarf = tokenById.get(movingToken);
      if (movedHarf) ctx.speak(movedHarf.spoken);
      banner.className = 'alpha-banner';
      banner.textContent = '';
      syncUI();
    }

    /** Allows dragging a placed (unlocked) Urdu harf back to the tray OR swapping it with another box! */
    function attachSlotInteraction(tile: HTMLButtonElement, slotIndex: number): void {
      tile.addEventListener('pointerdown', (startEvent) => {
        if (finished || lockedSlots.has(slotIndex)) return;
        if (startEvent.pointerType === 'mouse' && startEvent.button !== 0) return;

        const existingTokenId = placements.get(slotIndex);

        if (!existingTokenId) {
          if (selectedTokenId) {
            startEvent.preventDefault();
            placeTokenInSlot(selectedTokenId, slotIndex);
          }
          return;
        }

        startEvent.preventDefault();
        const harf = tokenById.get(existingTokenId);
        if (!harf) return;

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

        const findDropSlot = (cx: number, cy: number): number | null => {
          for (const [idx, el] of slotEls.entries()) {
            if (lockedSlots.has(idx) || idx === slotIndex) continue;
            const r = el.getBoundingClientRect();
            const pad = 10;
            if (cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad) {
              return idx;
            }
          }
          return null;
        };

        const onMove = (moveEv: PointerEvent) => {
          const dx = moveEv.clientX - startX;
          const dy = moveEv.clientY - startY;

          if (!dragging && Math.hypot(dx, dy) > 8) {
            dragging = true;
            selectedTokenId = null;
            tile.classList.add('is-dragging-source');
            ghost = document.createElement('div');
            ghost.className = 'alpha-drag-ghost urdu-char';
            ghost.textContent = harf.glyph;
            document.body.appendChild(ghost);
            ctx.playTone('tap');
          }

          if (dragging && ghost) {
            ghost.style.left = `${moveEv.clientX}px`;
            ghost.style.top = `${moveEv.clientY}px`;
            const target = findDropSlot(moveEv.clientX, moveEv.clientY);
            if (target !== hoveredSlot) {
              clearHover();
              hoveredSlot = target;
              if (target !== null) slotEls.get(target)?.classList.add('is-drop-hover');
            }
            trayBox.classList.toggle('is-return-hover', target === null);
          }
        };

        const onEnd = (endEv: PointerEvent) => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onEnd);
          window.removeEventListener('pointercancel', onEnd);

          tile.classList.remove('is-dragging-source');
          ghost?.remove();

          if (dragging) {
            const target = findDropSlot(endEv.clientX, endEv.clientY);
            clearHover();
            if (target !== null) {
              swapOrMoveSlot(slotIndex, target);
            } else {
              placements.delete(slotIndex);
              ctx.playTone('pop');
              syncUI();
            }
          } else {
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

    function attachPointerDrag(btn: HTMLButtonElement, tokenId: string, harf: UrduHarf): void {
      btn.addEventListener('pointerdown', (startEvent) => {
        if (finished || btn.disabled) return;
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

        const findDropSlot = (cx: number, cy: number): number | null => {
          for (const [idx, el] of slotEls.entries()) {
            if (lockedSlots.has(idx)) continue;
            const r = el.getBoundingClientRect();
            const pad = 10;
            if (cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad) {
              return idx;
            }
          }
          return null;
        };

        const onMove = (moveEv: PointerEvent) => {
          const dx = moveEv.clientX - startX;
          const dy = moveEv.clientY - startY;

          if (!dragging && Math.hypot(dx, dy) > 8) {
            dragging = true;
            btn.classList.add('is-dragging-source');
            ghost = document.createElement('div');
            ghost.className = 'alpha-drag-ghost urdu-char';
            ghost.textContent = harf.glyph;
            document.body.appendChild(ghost);
            ctx.playTone('tap');
          }

          if (dragging && ghost) {
            ghost.style.left = `${moveEv.clientX}px`;
            ghost.style.top = `${moveEv.clientY}px`;
            const target = findDropSlot(moveEv.clientX, moveEv.clientY);
            if (target !== hoveredSlot) {
              clearHover();
              hoveredSlot = target;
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
            const target = findDropSlot(endEv.clientX, endEv.clientY);
            clearHover();
            if (target !== null) {
              placeTokenInSlot(tokenId, target);
            }
          } else {
            selectedTokenId = selectedTokenId === tokenId ? null : tokenId;
            ctx.playTone('tap');
            if (selectedTokenId) ctx.speak(harf.spoken);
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
