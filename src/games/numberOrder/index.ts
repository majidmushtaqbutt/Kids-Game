import { pickNumericOptions } from '../../core/random';
import { randInt } from '../../core/random';
import type { ChoiceOption, GameModule } from '../../core/types';
import {
  burstMiniSparkle,
  burstOopsEffect,
  burstVictoryEffect,
} from '../../ui/confetti';

export type NumberOrderMode = 'before' | 'after' | 'between';

export interface NumberOrderData {
  mode: NumberOrderMode;
  slots: Array<number | null>; // null indicates the '?' draggable drop slot
  missingIndex: number;
  answer: number;
  choices: number[];
  maxHearts: number;
}

export function generateNumberOrderQuestion(mode: NumberOrderMode): NumberOrderData {
  // Strictly uses numbers 1 to 20!
  let slots: Array<number | null>;
  let missingIndex: number;
  let answer: number;

  if (mode === 'before') {
    const anchor = randInt(2, 20);
    answer = anchor - 1; // 1..19
    slots = [null, anchor];
    missingIndex = 0;
  } else if (mode === 'after') {
    const anchor = randInt(1, 19);
    answer = anchor + 1; // 2..20
    slots = [anchor, null];
    missingIndex = 1;
  } else {
    const left = randInt(1, 18);
    answer = left + 1; // 2..19
    const right = left + 2; // 3..20
    slots = [left, null, right];
    missingIndex = 1;
  }

  const choices = pickNumericOptions(answer, 1, 20, 4);

  return {
    mode,
    slots,
    missingIndex,
    answer,
    choices,
    maxHearts: 2,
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
}): GameModule<NumberOrderData, number> {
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
      const data = generateNumberOrderQuestion(config.mode);
      const options: ChoiceOption<number>[] = data.choices.map((value) => ({
        value,
        label: String(value),
        ariaLabel: String(value),
      }));

      let promptText = '';
      let spokenPrompt = '';
      let hintText = '';

      if (config.mode === 'before') {
        const anchor = data.slots[1]!;
        promptText = `Drag the number that comes BEFORE ${anchor}!`;
        spokenPrompt = `Drag the number that comes right before ${anchor} into the box!`;
        hintText = `Count down one step from ${anchor}!`;
      } else if (config.mode === 'after') {
        const anchor = data.slots[0]!;
        promptText = `Drag the number that comes AFTER ${anchor}!`;
        spokenPrompt = `Drag the number that comes right after ${anchor} into the box!`;
        hintText = `Count up one step from ${anchor}!`;
      } else {
        const left = data.slots[0]!;
        const right = data.slots[2]!;
        promptText = `Drag the number BETWEEN ${left} and ${right}!`;
        spokenPrompt = `Drag the number that comes in between ${left} and ${right}!`;
        hintText = `Count forward from ${left}: ${left}, blank, ${right}!`;
      }

      return {
        promptText,
        spokenPrompt,
        hintText,
        data,
        correctAnswer: data.answer,
        options,
      };
    },

    renderStage(container, data, ctx) {
      let placedNumber: number | null = null;
      let hearts = data.maxHearts;
      let hadMistake = false;
      let finished = false;
      const eliminatedNumbers = new Set<number>();

      const wrapper = document.createElement('div');
      wrapper.className = 'alpha-game';

      // Hearts + tip status row
      const statusRow = document.createElement('div');
      statusRow.className = 'alpha-status';

      const heartsEl = document.createElement('div');
      heartsEl.className = 'alpha-hearts';
      heartsEl.setAttribute('aria-label', 'Hearts left');

      const labelMap: Record<NumberOrderMode, string> = {
        before: '⬅️ Comes Before (1–20)',
        after: '➡️ Comes After (1–20)',
        between: '↔️ Comes Between (1–20)',
      };
      const tipPill = document.createElement('div');
      tipPill.className = 'stage-tip';
      tipPill.textContent = labelMap[data.mode];

      statusRow.append(heartsEl, tipPill);

      // Number tiles row with draggable drop slot!
      const row = document.createElement('div');
      row.className = 'order-row';

      let targetSlotEl!: HTMLButtonElement;

      data.slots.forEach((val, idx) => {
        if (idx > 0) {
          const arrow = document.createElement('span');
          arrow.className = 'order-arrow';
          arrow.textContent = '➜';
          arrow.setAttribute('aria-hidden', 'true');
          row.appendChild(arrow);
        }

        if (val === null) {
          const slot = document.createElement('button');
          slot.type = 'button';
          slot.className = 'order-tile is-missing';
          slot.style.animationDelay = `${idx * 0.08}s`;
          slot.textContent = '?';
          slot.setAttribute('aria-label', 'Drop missing number here');
          targetSlotEl = slot;
          attachSlotDragBack(slot);
          row.appendChild(slot);
        } else {
          const box = document.createElement('div');
          box.className = 'order-tile';
          box.style.animationDelay = `${idx * 0.08}s`;
          box.textContent = String(val);
          row.appendChild(box);
        }
      });

      // Draggable numbers tray
      const trayBox = document.createElement('div');
      trayBox.className = 'alpha-tray-wrap';

      const trayTitle = document.createElement('div');
      trayTitle.className = 'alpha-tray-title';
      trayTitle.textContent = '🧲 Drag a number into the box — drag back to change anytime!';

      const tray = document.createElement('div');
      tray.className = 'alpha-tray';

      const tokenEls = new Map<number, HTMLButtonElement>();
      data.choices.forEach((num) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'alpha-drag-tile order-drag-tile';
        btn.textContent = String(num);
        btn.setAttribute('aria-label', `Number ${num}`);
        attachTrayDrag(btn, num);
        tray.appendChild(btn);
        tokenEls.set(num, btn);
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
      hintBtn.textContent = '💡 Hint';
      hintBtn.addEventListener('click', () => {
        const msg = getHintMessage();
        banner.className = 'alpha-banner is-info';
        banner.textContent = `💡 ${msg}`;
        ctx.speak(msg);
      });

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'primary-btn alpha-check-btn';
      checkBtn.textContent = '✨ Check My Answer!';
      checkBtn.addEventListener('click', checkAnswer);

      actionRow.append(hintBtn, checkBtn);

      wrapper.append(statusRow, row, trayBox, banner, actionRow);
      container.appendChild(wrapper);

      function getHintMessage(): string {
        if (data.mode === 'before') {
          return `Count down 1 from ${data.slots[1]}!`;
        }
        if (data.mode === 'after') {
          return `Count up 1 from ${data.slots[0]}!`;
        }
        return `Count forward: ${data.slots[0]}, blank, ${data.slots[2]}!`;
      }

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

        targetSlotEl.textContent = placedNumber === null ? '?' : String(placedNumber);
        targetSlotEl.classList.toggle('is-filled', placedNumber !== null);
        targetSlotEl.classList.toggle('is-missing', placedNumber === null && !finished);
        targetSlotEl.disabled = finished;

        tokenEls.forEach((btn, num) => {
          const isPlaced = placedNumber === num;
          const isElim = eliminatedNumbers.has(num);
          btn.classList.toggle('is-used', isPlaced || isElim);
          btn.disabled = finished || isPlaced || isElim;
        });

        checkBtn.disabled = finished || placedNumber === null;
        checkBtn.classList.toggle('ready-pulse', !finished && placedNumber !== null);
        hintBtn.disabled = finished;
      }

      function placeNumber(num: number): void {
        if (finished || eliminatedNumbers.has(num)) return;
        placedNumber = num;

        targetSlotEl.classList.remove('drop-bounce', 'is-wrong');
        void targetSlotEl.offsetWidth;
        targetSlotEl.classList.add('drop-bounce');
        const r = targetSlotEl.getBoundingClientRect();
        burstMiniSparkle(r.left + r.width / 2, r.top + r.height / 2);

        ctx.playTone('snap');
        ctx.speak(String(num));
        banner.className = 'alpha-banner';
        banner.textContent = '';
        syncUI();
      }

      function checkAnswer(): void {
        if (finished || placedNumber === null) return;

        if (placedNumber === data.answer) {
          finished = true;
          const starsEarned = hadMistake ? 2 : 3;

          targetSlotEl.classList.remove('is-wrong', 'is-missing');
          targetSlotEl.classList.add('is-correct');
          row.querySelectorAll<HTMLElement>('.order-tile').forEach((tile, i) => {
            tile.style.animationDelay = `${i * 0.08}s`;
            tile.classList.add('win-wave');
          });

          burstVictoryEffect();
          ctx.playTone('win');

          const sentence = buildFullSentence();
          banner.className = 'alpha-banner is-win';
          banner.textContent = `🎉 Awesome! ${sentence} (+${starsEarned} ⭐)`;
          ctx.speak(`Hooray! ${sentence}! You earned ${starsEarned} stars!`);

          trayBox.style.display = 'none';
          actionRow.style.display = 'none';
          syncUI();

          ctx.reportCustomResult?.({
            won: true,
            solvedCount: 1,
            starsEarned,
          });
          return;
        }

        // Wrong answer!
        hadMistake = true;
        hearts = Math.max(0, hearts - 1);
        const wrongVal = placedNumber;
        eliminatedNumbers.add(wrongVal);

        targetSlotEl.classList.remove('is-wrong');
        void targetSlotEl.offsetWidth;
        targetSlotEl.classList.add('is-wrong');

        if (hearts <= 0) {
          finished = true;
          burstOopsEffect();
          ctx.playTone('lose');

          row.classList.remove('board-shake');
          void row.offsetWidth;
          row.classList.add('board-shake');

          targetSlotEl.classList.remove('is-wrong', 'is-missing');
          targetSlotEl.classList.add('is-revealed');
          targetSlotEl.textContent = String(data.answer);

          const sentence = buildFullSentence();
          banner.className = 'alpha-banner is-lose';
          banner.textContent = `☁️ Good try! ${sentence}`;
          ctx.speak(`Good try! The answer is ${data.answer}. ${sentence}`);

          trayBox.style.display = 'none';
          actionRow.style.display = 'none';
          renderHearts();

          ctx.reportCustomResult?.({
            won: false,
            solvedCount: 0,
            starsEarned: 0,
          });
        } else {
          ctx.playTone('wrong');
          const msg = `Oops, not ${wrongVal}! Hint: ${getHintMessage()}`;
          banner.className = 'alpha-banner is-retry';
          banner.textContent = `${msg} (${hearts} ❤️ left)`;
          ctx.speak(msg);
          renderHearts();

          window.setTimeout(() => {
            placedNumber = null;
            targetSlotEl.classList.remove('is-wrong');
            syncUI();
          }, 680);
        }
      }

      function buildFullSentence(): string {
        if (data.mode === 'before') {
          return `${data.answer} comes before ${data.slots[1]}.`;
        }
        if (data.mode === 'after') {
          return `${data.answer} comes after ${data.slots[0]}.`;
        }
        return `${data.answer} comes between ${data.slots[0]} and ${data.slots[2]}.`;
      }

      function isOverTarget(cx: number, cy: number): boolean {
        const r = targetSlotEl.getBoundingClientRect();
        const pad = 18;
        return cx >= r.left - pad && cx <= r.right + pad && cy >= r.top - pad && cy <= r.bottom + pad;
      }

      function attachTrayDrag(btn: HTMLButtonElement, num: number): void {
        btn.addEventListener('pointerdown', (startEv) => {
          if (finished || btn.disabled) return;
          if (startEv.pointerType === 'mouse' && startEv.button !== 0) return;

          startEv.preventDefault();
          const startX = startEv.clientX;
          const startY = startEv.clientY;
          let dragging = false;
          let ghost: HTMLDivElement | null = null;

          const onMove = (moveEv: PointerEvent) => {
            if (!dragging && Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY) > 8) {
              dragging = true;
              btn.classList.add('is-dragging-source');
              ghost = document.createElement('div');
              ghost.className = 'alpha-drag-ghost';
              ghost.textContent = String(num);
              document.body.appendChild(ghost);
              ctx.playTone('tap');
            }
            if (dragging && ghost) {
              ghost.style.left = `${moveEv.clientX}px`;
              ghost.style.top = `${moveEv.clientY}px`;
              targetSlotEl.classList.toggle('is-drop-hover', isOverTarget(moveEv.clientX, moveEv.clientY));
            }
          };

          const onEnd = (endEv: PointerEvent) => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);

            btn.classList.remove('is-dragging-source');
            ghost?.remove();
            targetSlotEl.classList.remove('is-drop-hover');

            if (dragging) {
              if (isOverTarget(endEv.clientX, endEv.clientY)) {
                placeNumber(num);
              }
            } else {
              // Friendly tap-to-place fallback!
              placeNumber(num);
            }
          };

          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onEnd);
          window.addEventListener('pointercancel', onEnd);
        });
      }

      function attachSlotDragBack(slot: HTMLButtonElement): void {
        slot.addEventListener('pointerdown', (startEv) => {
          if (finished || placedNumber === null) return;
          if (startEv.pointerType === 'mouse' && startEv.button !== 0) return;

          startEv.preventDefault();
          const currentVal = placedNumber;
          const startX = startEv.clientX;
          const startY = startEv.clientY;
          let dragging = false;
          let ghost: HTMLDivElement | null = null;

          const onMove = (moveEv: PointerEvent) => {
            if (!dragging && Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY) > 8) {
              dragging = true;
              slot.classList.add('is-dragging-source');
              ghost = document.createElement('div');
              ghost.className = 'alpha-drag-ghost';
              ghost.textContent = String(currentVal);
              document.body.appendChild(ghost);
              ctx.playTone('tap');
            }
            if (dragging && ghost) {
              ghost.style.left = `${moveEv.clientX}px`;
              ghost.style.top = `${moveEv.clientY}px`;
              trayBox.classList.toggle('is-return-hover', !isOverTarget(moveEv.clientX, moveEv.clientY));
            }
          };

          const onEnd = (endEv: PointerEvent) => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);

            slot.classList.remove('is-dragging-source');
            ghost?.remove();
            trayBox.classList.remove('is-return-hover');

            if (dragging) {
              if (!isOverTarget(endEv.clientX, endEv.clientY)) {
                placedNumber = null;
                ctx.playTone('pop');
                syncUI();
              }
            } else {
              // Tap placed tile to send back to tray!
              placedNumber = null;
              ctx.playTone('pop');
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
  subtitle: 'Drag the number before (1–20)',
  icon: '⬅️',
  accent: '#ff8f5c',
});

export const afterGame = createNumberOrderGame({
  id: 'num-after',
  mode: 'after',
  title: 'What Comes After?',
  shortTitle: 'Comes After',
  subtitle: 'Drag the number after (1–20)',
  icon: '➡️',
  accent: '#46b6ee',
});

export const betweenGame = createNumberOrderGame({
  id: 'num-between',
  mode: 'between',
  title: 'What Comes Between?',
  shortTitle: 'Comes Between',
  subtitle: 'Drag the middle number (1–20)',
  icon: '↔️',
  accent: '#54c99b',
});

export const NUMBER_ORDER_GAMES: readonly GameModule<NumberOrderData, number>[] = [
  beforeGame,
  afterGame,
  betweenGame,
];
