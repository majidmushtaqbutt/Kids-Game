import { shuffle } from '../../core/random';
import type { ChoiceOption, DifficultyConfig, GameModule } from '../../core/types';
import {
  burstMiniSparkle,
  burstOopsEffect,
  burstVictoryEffect,
} from '../../ui/confetti';
import { MATCH_THEMES, type MatchItemVisual, type MatchPair, type MatchTheme } from './data';

const LINE_COLORS = ['#42b8e8', '#44c995', '#ff9d5c', '#a370f7', '#ff6fa3'];

export interface MatchRoundData {
  themeId: string;
  leftPairs: MatchPair[];
  rightPairs: MatchPair[];
  maxHearts: number;
}

export function generateMatchRound(
  theme: MatchTheme,
  difficulty: DifficultyConfig,
): MatchRoundData {
  const desiredCount = difficulty.level === 1 ? 3 : difficulty.level === 2 ? 4 : 5;
  const pool =
    theme.id === 'match-num-obj'
      ? theme.pairs.filter((_, idx) => idx < (difficulty.level === 1 ? 5 : difficulty.level === 2 ? 8 : 10))
      : theme.pairs;

  const picked = shuffle(pool).slice(0, Math.min(desiredCount, pool.length));
  const leftPairs = [...picked];

  // Shuffle right column so it never matches straight across row-for-row.
  let rightPairs = shuffle(picked);
  if (picked.length > 1) {
    let attempts = 0;
    while (
      attempts < 10 &&
      rightPairs.every((p, idx) => p.id === leftPairs[idx].id)
    ) {
      rightPairs = shuffle(picked);
      attempts++;
    }
  }

  return {
    themeId: theme.id,
    leftPairs,
    rightPairs,
    maxHearts: 3,
  };
}

function renderShapeSvg(shapeName: string): string {
  switch (shapeName) {
    case 'circle':
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><circle cx="32" cy="32" r="24" fill="#46b6ee" stroke="#2488be" stroke-width="4"/></svg>`;
    case 'triangle':
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><polygon points="32,8 56,54 8,54" fill="#ff9d5c" stroke="#d46b2f" stroke-width="4" stroke-linejoin="round"/></svg>`;
    case 'square':
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><rect x="10" y="10" width="44" height="44" rx="6" fill="#5cd4a6" stroke="#2a9c72" stroke-width="4"/></svg>`;
    case 'rectangle':
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><rect x="6" y="16" width="52" height="32" rx="6" fill="#9c73f5" stroke="#6943be" stroke-width="4"/></svg>`;
    case 'star':
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><polygon points="32,6 39,24 58,25 43,38 48,57 32,46 16,57 21,38 6,25 25,24" fill="#ffd166" stroke="#d39620" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
    case 'heart':
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><path d="M32 54 C32 54 10 40 10 23 A11 11 0 0 1 32 18 A11 11 0 0 1 54 23 C54 40 32 54 32 54 Z" fill="#ff70a6" stroke="#cb3c73" stroke-width="4" stroke-linejoin="round"/></svg>`;
    case 'oval':
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><ellipse cx="32" cy="32" rx="20" ry="26" fill="#74d3f7" stroke="#2d95bd" stroke-width="4"/></svg>`;
    case 'diamond':
    default:
      return `<svg viewBox="0 0 64 64" class="mp-shape-svg"><polygon points="32,6 54,32 32,58 10,32" fill="#b48cf7" stroke="#784ec2" stroke-width="4" stroke-linejoin="round"/></svg>`;
  }
}

function createItemVisual(visual: MatchItemVisual): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'mp-visual';

  if (visual.kind === 'text') {
    const t = document.createElement('span');
    t.className = 'mp-text-val';
    t.textContent = visual.value;
    wrap.appendChild(t);
  } else if (visual.kind === 'emoji') {
    const e = document.createElement('span');
    e.className = 'mp-emoji-val';
    e.textContent = visual.value;
    wrap.appendChild(e);
  } else if (visual.kind === 'shadow') {
    const s = document.createElement('span');
    s.className = 'mp-emoji-val mp-shadow';
    s.textContent = visual.value;
    wrap.appendChild(s);
  } else if (visual.kind === 'multi-emoji') {
    const g = document.createElement('div');
    g.className = 'mp-multi-grid';
    const count = visual.repeatCount ?? 1;
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.textContent = visual.value;
      g.appendChild(dot);
    }
    wrap.appendChild(g);
  } else if (visual.kind === 'color') {
    const blob = document.createElement('span');
    blob.className = 'mp-color-dot';
    blob.style.background = visual.value;
    wrap.appendChild(blob);
  } else if (visual.kind === 'shape') {
    wrap.innerHTML = renderShapeSvg(visual.value);
  }

  if (visual.label) {
    const cap = document.createElement('small');
    cap.className = 'mp-caption';
    cap.textContent = visual.label;
    wrap.appendChild(cap);
  }

  return wrap;
}

export function createMatchPuzzleGame(theme: MatchTheme): GameModule<MatchRoundData, string> {
  return {
    id: theme.id,
    category: 'matching',
    title: theme.title,
    shortTitle: theme.shortTitle,
    subtitle: theme.subtitle,
    icon: theme.icon,
    accent: theme.accent,
    badge: theme.badge,
    customMode: true,

    generateQuestion(difficulty) {
      const data = generateMatchRound(theme, difficulty);
      const firstId = data.leftPairs[0]?.id ?? 'p0';
      const options: ChoiceOption<string>[] = [
        { value: firstId, label: firstId },
        { value: `${firstId}-alt`, label: firstId },
      ];
      return {
        promptText: theme.prompt,
        spokenPrompt: theme.spokenPrompt,
        hintText: theme.hint,
        data,
        correctAnswer: firstId,
        options,
      };
    },

    renderStage(container, data, ctx) {
      const matchedIds = new Set<string>();
      const matchedLines: Array<{ pairId: string; color: string; revealed?: boolean }> = [];
      let hearts = data.maxHearts;
      let hadMistake = false;
      let finished = false;
      let selectedLeftId: string | null = null;
      let activeDragId: string | null = null;
      let dragLinePath: SVGPathElement | null = null;
      let flashLinePath: SVGPathElement | null = null;

      const wrapper = document.createElement('div');
      wrapper.className = 'mp-game';

      // Status row
      const statusRow = document.createElement('div');
      statusRow.className = 'alpha-status';

      const heartsEl = document.createElement('div');
      heartsEl.className = 'alpha-hearts';
      heartsEl.setAttribute('aria-label', 'Hearts left');

      const progressPill = document.createElement('div');
      progressPill.className = 'stage-tip';

      statusRow.append(heartsEl, progressPill);

      // Tip
      const tip = document.createElement('div');
      tip.className = 'mp-tip';
      tip.textContent = '✏️ Drag a line from Left to Right — or tap one on each side!';

      // Board with SVG overlay for smooth curved connecting lines!
      const board = document.createElement('div');
      board.className = 'mp-board';

      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('mp-lines-svg');
      svg.setAttribute('aria-hidden', 'true');

      const leftCol = document.createElement('div');
      leftCol.className = 'mp-col mp-col-left';

      const rightCol = document.createElement('div');
      rightCol.className = 'mp-col mp-col-right';

      const leftEls = new Map<string, HTMLButtonElement>();
      const rightEls = new Map<string, HTMLButtonElement>();
      const leftDots = new Map<string, HTMLSpanElement>();
      const rightDots = new Map<string, HTMLSpanElement>();

      data.leftPairs.forEach((pair, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'mp-card mp-card-left';
        card.style.animationDelay = `${idx * 0.05}s`;
        card.dataset.pairId = pair.id;
        card.setAttribute('aria-label', pair.left.spoken);

        const visual = createItemVisual(pair.left);
        const dot = document.createElement('span');
        dot.className = 'mp-dot mp-dot-right';
        dot.setAttribute('aria-hidden', 'true');

        card.append(visual, dot);
        leftEls.set(pair.id, card);
        leftDots.set(pair.id, dot);
        attachLeftInteraction(card, pair);
        leftCol.appendChild(card);
      });

      data.rightPairs.forEach((pair, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'mp-card mp-card-right';
        card.style.animationDelay = `${idx * 0.05}s`;
        card.dataset.pairId = pair.id;
        card.setAttribute('aria-label', pair.right.spoken);

        const dot = document.createElement('span');
        dot.className = 'mp-dot mp-dot-left';
        dot.setAttribute('aria-hidden', 'true');

        const visual = createItemVisual(pair.right);
        card.append(dot, visual);
        rightEls.set(pair.id, card);
        rightDots.set(pair.id, dot);

        card.addEventListener('click', () => {
          if (finished || matchedIds.has(pair.id)) return;
          ctx.speak(pair.right.spoken);
          if (selectedLeftId) {
            tryMatch(selectedLeftId, pair.id);
          } else {
            ctx.playTone('tap');
          }
        });

        rightCol.appendChild(card);
      });

      board.append(svg, leftCol, rightCol);

      // Win / Lose banner
      const banner = document.createElement('div');
      banner.className = 'alpha-banner';
      banner.setAttribute('aria-live', 'polite');

      wrapper.append(statusRow, tip, board, banner);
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

      function getRelativePoint(el: HTMLElement): { x: number; y: number } {
        const b = board.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        return {
          x: r.left - b.left + r.width / 2,
          y: r.top - b.top + r.height / 2,
        };
      }

      function makeCurvePath(x1: number, y1: number, x2: number, y2: number): string {
        const dx = Math.max(36, Math.abs(x2 - x1) * 0.45);
        return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
      }

      function redrawSvgLines(): void {
        const bRect = board.getBoundingClientRect();
        svg.setAttribute('viewBox', `0 0 ${Math.max(1, bRect.width)} ${Math.max(1, bRect.height)}`);
        svg.innerHTML = '';

        matchedLines.forEach((line) => {
          const lDot = leftDots.get(line.pairId);
          const rDot = rightDots.get(line.pairId);
          if (!lDot || !rDot) return;
          const p1 = getRelativePoint(lDot);
          const p2 = getRelativePoint(rDot);
          const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', makeCurvePath(p1.x, p1.y, p2.x, p2.y));
          path.setAttribute('fill', 'none');
          path.setAttribute('stroke', line.color);
          path.setAttribute('stroke-width', '6');
          path.setAttribute('stroke-linecap', 'round');
          if (line.revealed) {
            path.setAttribute('stroke-dasharray', '10 8');
          }
          svg.appendChild(path);
        });

        if (flashLinePath) svg.appendChild(flashLinePath);
        if (dragLinePath) svg.appendChild(dragLinePath);
      }

      function syncUI(): void {
        renderHearts();
        progressPill.textContent = `Matched: ${matchedIds.size} / ${data.leftPairs.length}`;

        leftEls.forEach((card, id) => {
          const matched = matchedIds.has(id);
          card.classList.toggle('is-matched', matched);
          card.classList.toggle('is-selected', selectedLeftId === id && !matched);
          card.disabled = finished || matched;
        });

        rightEls.forEach((card, id) => {
          const matched = matchedIds.has(id);
          card.classList.toggle('is-matched', matched);
          card.disabled = finished || matched;
        });

        redrawSvgLines();
      }

      function tryMatch(leftId: string, rightId: string): void {
        if (finished || matchedIds.has(leftId) || matchedIds.has(rightId)) return;

        selectedLeftId = null;
        const leftCard = leftEls.get(leftId);
        const rightCard = rightEls.get(rightId);

        if (leftId === rightId) {
          matchedIds.add(leftId);
          const color = LINE_COLORS[(matchedIds.size - 1) % LINE_COLORS.length];
          matchedLines.push({ pairId: leftId, color });

          if (leftCard) {
            leftCard.style.setProperty('--match-color', color);
            leftCard.classList.add('drop-bounce');
            const r = leftCard.getBoundingClientRect();
            burstMiniSparkle(r.left + r.width / 2, r.top + r.height / 2);
          }
          if (rightCard) {
            rightCard.style.setProperty('--match-color', color);
            rightCard.classList.add('drop-bounce');
            const r = rightCard.getBoundingClientRect();
            burstMiniSparkle(r.left + r.width / 2, r.top + r.height / 2);
          }

          ctx.playTone('correct');
          banner.className = 'alpha-banner is-info';
          banner.textContent = '✨ Great match!';
          syncUI();

          if (matchedIds.size === data.leftPairs.length) {
            triggerWin();
          }
          return;
        }

        // Wrong match!
        hadMistake = true;
        hearts = Math.max(0, hearts - 1);

        // Flash a brief coral red line between the mismatched dots
        const lDot = leftDots.get(leftId);
        const rDot = rightDots.get(rightId);
        if (lDot && rDot) {
          const p1 = getRelativePoint(lDot);
          const p2 = getRelativePoint(rDot);
          const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          p.setAttribute('d', makeCurvePath(p1.x, p1.y, p2.x, p2.y));
          p.setAttribute('fill', 'none');
          p.setAttribute('stroke', '#ee5d86');
          p.setAttribute('stroke-width', '5');
          p.setAttribute('stroke-linecap', 'round');
          p.setAttribute('stroke-dasharray', '8 8');
          flashLinePath = p;
          redrawSvgLines();
          window.setTimeout(() => {
            if (flashLinePath === p) {
              flashLinePath = null;
              redrawSvgLines();
            }
          }, 520);
        }

        [leftCard, rightCard].forEach((el) => {
          el?.classList.remove('is-wrong');
          void el?.offsetWidth;
          el?.classList.add('is-wrong');
        });
        window.setTimeout(() => {
          leftCard?.classList.remove('is-wrong');
          rightCard?.classList.remove('is-wrong');
        }, 420);

        if (hearts <= 0) {
          triggerLose();
        } else {
          ctx.playTone('wrong');
          banner.className = 'alpha-banner is-retry';
          banner.textContent = `Oops, not a match! Try again (${hearts} ❤️ left)`;
          ctx.speak('Oops, those do not match. Try again!');
          syncUI();
        }
      }

      function triggerWin(): void {
        finished = true;
        const starsEarned = hadMistake ? 2 : 3;
        burstVictoryEffect();
        ctx.playTone('win');

        board.querySelectorAll<HTMLElement>('.mp-card').forEach((card, i) => {
          card.style.animationDelay = `${i * 0.04}s`;
          card.classList.add('win-wave');
        });

        banner.className = 'alpha-banner is-win';
        banner.textContent = `🎉 You Matched Them All! (+${starsEarned} ⭐)`;
        ctx.speak(`Hooray! You matched them all and earned ${starsEarned} stars!`);
        tip.style.display = 'none';
        syncUI();

        ctx.reportCustomResult?.({
          won: true,
          solvedCount: data.leftPairs.length,
          starsEarned,
        });
      }

      function triggerLose(): void {
        finished = true;
        burstOopsEffect();
        ctx.playTone('lose');

        board.classList.remove('board-shake');
        void board.offsetWidth;
        board.classList.add('board-shake');

        // Draw glowing golden dashed lines revealing all missed matches!
        data.leftPairs.forEach((pair) => {
          if (!matchedIds.has(pair.id)) {
            matchedLines.push({ pairId: pair.id, color: '#f2b12e', revealed: true });
            leftEls.get(pair.id)?.classList.add('is-revealed');
            rightEls.get(pair.id)?.classList.add('is-revealed');
          }
        });

        banner.className = 'alpha-banner is-lose';
        banner.textContent = '☁️ Good try! Look at the gold lines to see every match!';
        ctx.speak('Good try! Look at the golden lines to learn the right matches!');
        tip.style.display = 'none';
        syncUI();

        ctx.reportCustomResult?.({
          won: false,
          solvedCount: matchedIds.size,
          starsEarned: 0,
        });
      }

      function attachLeftInteraction(card: HTMLButtonElement, pair: MatchPair): void {
        card.addEventListener('pointerdown', (startEv) => {
          if (finished || matchedIds.has(pair.id)) return;
          if (startEv.pointerType === 'mouse' && startEv.button !== 0) return;

          const startX = startEv.clientX;
          const startY = startEv.clientY;
          let dragging = false;
          let hoveredRightId: string | null = null;

          const findRightTarget = (cx: number, cy: number): string | null => {
            for (const [id, rCard] of rightEls.entries()) {
              if (matchedIds.has(id)) continue;
              const r = rCard.getBoundingClientRect();
              const pad = 12;
              if (
                cx >= r.left - pad &&
                cx <= r.right + pad &&
                cy >= r.top - pad &&
                cy <= r.bottom + pad
              ) {
                return id;
              }
            }
            return null;
          };

          const clearHover = () => {
            if (hoveredRightId) {
              rightEls.get(hoveredRightId)?.classList.remove('is-drop-hover');
              hoveredRightId = null;
            }
          };

          const onMove = (moveEv: PointerEvent) => {
            const dist = Math.hypot(moveEv.clientX - startX, moveEv.clientY - startY);
            if (!dragging && dist > 10) {
              dragging = true;
              activeDragId = pair.id;
              selectedLeftId = pair.id;
              card.classList.add('is-selected');
              ctx.playTone('tap');
            }
            if (dragging) {
              const lDot = leftDots.get(pair.id);
              if (!lDot) return;
              const p1 = getRelativePoint(lDot);
              const bRect = board.getBoundingClientRect();
              const p2 = { x: moveEv.clientX - bRect.left, y: moveEv.clientY - bRect.top };

              const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
              path.setAttribute('d', makeCurvePath(p1.x, p1.y, p2.x, p2.y));
              path.setAttribute('fill', 'none');
              path.setAttribute('stroke', '#7c62f0');
              path.setAttribute('stroke-width', '6');
              path.setAttribute('stroke-linecap', 'round');
              dragLinePath = path;
              redrawSvgLines();

              const target = findRightTarget(moveEv.clientX, moveEv.clientY);
              if (target !== hoveredRightId) {
                clearHover();
                hoveredRightId = target;
                if (target) rightEls.get(target)?.classList.add('is-drop-hover');
              }
            }
          };

          const onEnd = (endEv: PointerEvent) => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onEnd);
            window.removeEventListener('pointercancel', onEnd);

            dragLinePath = null;
            activeDragId = null;

            if (dragging) {
              const target = findRightTarget(endEv.clientX, endEv.clientY);
              clearHover();
              if (target) {
                tryMatch(pair.id, target);
              } else {
                selectedLeftId = null;
                syncUI();
              }
            } else {
              // Tap-to-match mode!
              selectedLeftId = selectedLeftId === pair.id ? null : pair.id;
              ctx.playTone('tap');
              if (selectedLeftId) ctx.speak(pair.left.spoken);
              syncUI();
            }
          };

          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onEnd);
          window.addEventListener('pointercancel', onEnd);
          void activeDragId;
        });
      }

      // Keep curved lines crisp when resizing or rotating tablets/phones
      const onResize = () => {
        if (!board.isConnected) {
          window.removeEventListener('resize', onResize);
          return;
        }
        redrawSvgLines();
      };
      window.addEventListener('resize', onResize);

      syncUI();
      window.requestAnimationFrame(redrawSvgLines);
    },
  };
}

export const MATCH_PUZZLE_GAMES: readonly GameModule<MatchRoundData, string>[] =
  MATCH_THEMES.map((theme) => createMatchPuzzleGame(theme));
