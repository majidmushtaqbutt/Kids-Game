import { playTone, speak, stopSpeech } from '../core/audio';
import {
  advanceSession,
  createSession,
  getProgressPercent,
  recordAttempt,
  type SessionState,
} from '../core/engine';
import { pickRandom } from '../core/random';
import { getDifficultyConfig } from '../core/storage';
import type { GameModule, GeneratedQuestion, SaveState } from '../core/types';
import { burstConfetti } from './confetti';
import { CHEER_MESSAGES, RETRY_MESSAGES } from './icons';

export interface GameViewCallbacks {
  getState: () => SaveState;
  updateState: (next: SaveState) => void;
  onExitHome: () => void;
  onOpenRewards: () => void;
}

export function mountGameView(
  container: HTMLElement,
  game: GameModule<any, any>,
  callbacks: GameViewCallbacks,
): void {
  const initial = callbacks.getState();
  let session: SessionState = createSession(game.id, initial.settings.questionsPerRound);
  let customStreak = 0;
  let currentQuestion: GeneratedQuestion<any, any>;

  const panel = document.createElement('section');
  panel.className = 'panel';

  const head = document.createElement('div');
  head.className = 'panel-head';
  const titleEl = document.createElement('h2');
  titleEl.textContent = `${game.icon} ${game.title}`;
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'secondary-btn';
  backBtn.textContent = '← Home';
  backBtn.addEventListener('click', () => {
    stopSpeech();
    callbacks.onExitHome();
  });
  head.append(titleEl, backBtn);

  const metaRow = document.createElement('div');
  metaRow.className = 'round-meta';
  const roundLabel = document.createElement('span');
  const roundScore = document.createElement('span');
  metaRow.append(roundLabel, roundScore);

  const progressWrap = document.createElement('div');
  progressWrap.className = 'progress-wrap';
  const progressBar = document.createElement('div');
  progressBar.className = 'progress-bar';
  progressWrap.appendChild(progressBar);

  const body = document.createElement('div');
  panel.append(head, metaRow, progressWrap, body);
  container.innerHTML = '';
  container.appendChild(panel);

  function renderSummary(): void {
    progressBar.style.width = '100%';
    roundLabel.textContent = 'ROUND COMPLETE!';
    roundScore.textContent = `⭐ +${session.starsEarned}`;
    burstConfetti(45);
    playTone('win');

    const perfect = session.score === session.totalQuestions;
    const summaryText = perfect
      ? `Perfect score! You got all ${session.totalQuestions} right and earned ${session.starsEarned} stars!`
      : `Awesome job! You solved ${session.score} out of ${session.totalQuestions} and earned ${session.starsEarned} stars!`;
    speak(summaryText);

    body.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'summary-box';

    const trophy = document.createElement('div');
    trophy.className = 'summary-trophy';
    trophy.textContent = perfect ? '🏆' : '🌟';

    const h = document.createElement('h2');
    h.style.color = '#513fa1';
    h.textContent = perfect ? 'Superstar Round!' : 'Round Complete!';

    const p = document.createElement('p');
    p.style.fontWeight = '700';
    p.style.color = '#6e6496';
    p.textContent = summaryText;

    const stats = document.createElement('div');
    stats.className = 'summary-stats';
    stats.innerHTML = `
      <div class="summary-pill">🎯 ${session.score}/${session.totalQuestions} Solved</div>
      <div class="summary-pill">⭐ +${session.starsEarned} Stars Earned</div>
      <div class="summary-pill">🏦 ${callbacks.getState().starBalance} Total Balance</div>
    `;

    const actions = document.createElement('div');
    actions.className = 'action-row';

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'primary-btn';
    replayBtn.textContent = '🔁 Play Again';
    replayBtn.addEventListener('click', () => {
      session = createSession(game.id, callbacks.getState().settings.questionsPerRound);
      renderQuestion();
    });

    const rewardsBtn = document.createElement('button');
    rewardsBtn.type = 'button';
    rewardsBtn.className = 'secondary-btn';
    rewardsBtn.textContent = '🎁 Spend Stars';
    rewardsBtn.addEventListener('click', () => {
      stopSpeech();
      callbacks.onOpenRewards();
    });

    const homeBtn = document.createElement('button');
    homeBtn.type = 'button';
    homeBtn.className = 'secondary-btn';
    homeBtn.textContent = '🏠 More Games';
    homeBtn.addEventListener('click', () => {
      stopSpeech();
      callbacks.onExitHome();
    });

    actions.append(replayBtn, rewardsBtn, homeBtn);
    box.append(trophy, h, p, stats, actions);
    body.appendChild(box);
  }

  function renderQuestion(): void {
    const state = callbacks.getState();
    const diff = getDifficultyConfig(state.settings);
    currentQuestion = game.generateQuestion(diff);

    roundLabel.textContent = `QUESTION ${session.currentIndex + 1} OF ${session.totalQuestions}`;
    roundScore.textContent = `⭐ +${session.starsEarned}`;
    progressBar.style.width = `${getProgressPercent(session)}%`;

    body.innerHTML = '';

    const promptRow = document.createElement('div');
    promptRow.className = 'prompt-row';

    const promptEl = document.createElement('div');
    promptEl.className = 'prompt';
    promptEl.textContent = currentQuestion.promptText;

    const speakBtn = document.createElement('button');
    speakBtn.type = 'button';
    speakBtn.className = 'speak-btn';
    speakBtn.title = 'Hear question again';
    speakBtn.setAttribute('aria-label', 'Hear question again');
    speakBtn.textContent = '🔊';
    speakBtn.addEventListener('click', () => speak(currentQuestion.spokenPrompt));

    promptRow.append(promptEl, speakBtn);

    const stage = document.createElement('div');
    stage.className = 'stage';

    const choicesGrid = document.createElement('div');
    choicesGrid.className = `choices-grid${currentQuestion.options.length === 2 ? ' two-col' : ''}`;

    const feedback = document.createElement('div');
    feedback.className = 'feedback';
    feedback.setAttribute('aria-live', 'polite');

    const actionRow = document.createElement('div');
    actionRow.className = 'action-row';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'primary-btn';
    nextBtn.style.display = 'none';
    const isLast = session.currentIndex + 1 >= session.totalQuestions;
    nextBtn.textContent = isLast ? '🎉 See My Stars!' : 'Next Question ➜';
    nextBtn.addEventListener('click', () => {
      session = advanceSession(session);
      if (session.complete) {
        renderSummary();
      } else {
        renderQuestion();
      }
    });

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'secondary-btn';
    hintBtn.textContent = '💡 Hint';
    hintBtn.addEventListener('click', () => {
      feedback.className = 'feedback is-retry';
      feedback.textContent = currentQuestion.hintText;
      speak(currentQuestion.hintText);
    });

    actionRow.append(hintBtn, nextBtn);

    const buttonRefs: Array<{ value: string | number; el: HTMLButtonElement }> = [];

    const handleChoice = (chosenValue: string | number, clickedBtn?: HTMLButtonElement) => {
      if (session.resolved) return;

      const isCorrect = chosenValue === currentQuestion.correctAnswer;
      const result = recordAttempt(session, callbacks.getState(), isCorrect, 2);
      session = result.session;
      callbacks.updateState(result.save);

      roundScore.textContent = `⭐ +${session.starsEarned}`;
      progressBar.style.width = `${getProgressPercent(session)}%`;

      if (result.outcome === 'correct-first' || result.outcome === 'correct-retry') {
        clickedBtn?.classList.add('correct');
        const msg = pickRandom(CHEER_MESSAGES);
        feedback.className = 'feedback';
        feedback.textContent = `${msg} (+${result.starsAdded} ⭐)`;
        playTone('correct');
        speak(msg);
        if (result.outcome === 'correct-first') {
          burstConfetti(16);
        }
        buttonRefs.forEach((ref) => {
          ref.el.disabled = true;
        });
        hintBtn.style.display = 'none';
        nextBtn.style.display = 'inline-flex';
      } else if (result.outcome === 'retry') {
        if (clickedBtn) {
          clickedBtn.classList.add('wrong');
          clickedBtn.disabled = true;
        }
        const retryMsg = `${pickRandom(RETRY_MESSAGES)} Hint: ${currentQuestion.hintText}`;
        feedback.className = 'feedback is-retry';
        feedback.textContent = retryMsg;
        playTone('wrong');
        speak(retryMsg);
      } else {
        clickedBtn?.classList.add('wrong');
        buttonRefs.forEach((ref) => {
          ref.el.disabled = true;
          if (ref.value === currentQuestion.correctAnswer) {
            ref.el.classList.add('correct');
          }
        });
        const formatted = currentQuestion.formatAnswer
          ? currentQuestion.formatAnswer(currentQuestion.correctAnswer)
          : String(currentQuestion.correctAnswer);
        feedback.className = 'feedback is-error';
        feedback.textContent = `Good try! The answer is ${formatted}. Let's do the next one!`;
        playTone('wrong');
        speak(`Good try! The answer is ${formatted}.`);
        hintBtn.style.display = 'none';
        nextBtn.style.display = 'inline-flex';
      }
    };

    currentQuestion.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.setAttribute('aria-label', opt.ariaLabel ?? opt.label);

      if (game.renderOptionContent) {
        game.renderOptionContent(btn, opt);
      } else {
        const labelSpan = document.createElement('span');
        labelSpan.textContent = opt.label;
        btn.appendChild(labelSpan);
        if (opt.sublabel) {
          const sub = document.createElement('small');
          sub.textContent = opt.sublabel;
          btn.appendChild(sub);
        }
      }

      btn.addEventListener('click', () => handleChoice(opt.value, btn));
      buttonRefs.push({ value: opt.value, el: btn });
      choicesGrid.appendChild(btn);
    });

    if (game.customMode) {
      // Custom interactive puzzle (e.g., drag-and-drop Missing Alphabet) handles its own controls & win/lose effects!
      const postActionRow = document.createElement('div');
      postActionRow.className = 'action-row';
      postActionRow.style.marginTop = '14px';

      const newBoardBtn = document.createElement('button');
      newBoardBtn.type = 'button';
      newBoardBtn.className = 'primary-btn';
      newBoardBtn.style.display = 'none';
      newBoardBtn.textContent = '🔁 Try Another Board!';
      newBoardBtn.addEventListener('click', () => {
        session = createSession(game.id, 1);
        renderQuestion();
      });

      const homeAfterBtn = document.createElement('button');
      homeAfterBtn.type = 'button';
      homeAfterBtn.className = 'secondary-btn';
      homeAfterBtn.style.display = 'none';
      homeAfterBtn.textContent = '🏠 More Games';
      homeAfterBtn.addEventListener('click', () => {
        stopSpeech();
        callbacks.onExitHome();
      });

      postActionRow.append(newBoardBtn, homeAfterBtn);

      roundLabel.textContent = `${diff.label.toUpperCase()}`;
      roundScore.textContent = `⭐ ${callbacks.getState().starBalance}`;
      progressBar.style.width = '100%';

      game.renderStage(stage, currentQuestion.data, {
        speak,
        playTone,
        difficulty: diff,
        submitAnswer: () => {},
        reportCustomResult: (outcome) => {
          const cur = callbacks.getState();
          const prevGame = cur.perGame[game.id] ?? { played: 0, correct: 0, bestStreak: 0 };
          const starsAdded = outcome.starsEarned ?? (outcome.won ? 3 : 0);
          customStreak = outcome.won ? customStreak + 1 : 0;

          callbacks.updateState({
            ...cur,
            totalStars: cur.totalStars + starsAdded,
            starBalance: cur.starBalance + starsAdded,
            totalPlayed: cur.totalPlayed + 1,
            totalCorrect: cur.totalCorrect + (outcome.won ? 1 : 0),
            bestStreak: Math.max(cur.bestStreak, customStreak),
            perGame: {
              ...cur.perGame,
              [game.id]: {
                played: prevGame.played + 1,
                correct: prevGame.correct + (outcome.won ? 1 : 0),
                bestStreak: Math.max(prevGame.bestStreak, customStreak),
              },
            },
          });

          roundScore.textContent = outcome.won ? `⭐ +${starsAdded}` : '☁️ Try Again!';
          newBoardBtn.style.display = 'inline-flex';
          homeAfterBtn.style.display = 'inline-flex';
        },
      });

      stage.classList.add('stage-custom');
      body.append(promptRow, stage, postActionRow);
      speak(currentQuestion.spokenPrompt);
      return;
    }

    game.renderStage(stage, currentQuestion.data, {
      speak,
      playTone,
      submitAnswer: (val) => handleChoice(val),
    });

    body.append(promptRow, stage, choicesGrid, feedback, actionRow);
    speak(currentQuestion.spokenPrompt);
  }

  renderQuestion();
}
