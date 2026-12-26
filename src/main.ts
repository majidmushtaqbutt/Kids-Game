import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';

import { configureAudio, stopSpeech } from './core/audio';
import { getGameById } from './core/registry';
import { loadState, saveState } from './core/storage';
import type { AppView, GameCategory, SaveState } from './core/types';
import { mountGameView } from './ui/gameView';
import { renderHomeView } from './ui/home';
import { mountParentView } from './ui/parentView';
import { renderRewardsView } from './ui/rewardsView';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Root #app element not found');
}

let state: SaveState = loadState();
let currentView: AppView = 'home';
let activeCategory: GameCategory | 'all' = 'all';
let activeGameId = '';

configureAudio({
  soundOn: state.settings.soundOn,
  voiceOn: state.settings.voiceOn,
  voiceLang: state.settings.voiceLang,
});

const headerEl = document.createElement('header');
headerEl.className = 'top-bar';

const mainEl = document.createElement('main');
root.append(headerEl, mainEl);

function updateState(next: SaveState): void {
  state = next;
  saveState(state);
  configureAudio({
    soundOn: state.settings.soundOn,
    voiceOn: state.settings.voiceOn,
    voiceLang: state.settings.voiceLang,
  });
  renderHeader();
}

let toastTimer: number | undefined;
function showToast(message: string): void {
  document.querySelectorAll('.toast').forEach((el) => el.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.remove(), 2600);
}

function navigate(view: AppView, gameId = ''): void {
  stopSpeech();
  currentView = view;
  activeGameId = gameId;
  renderHeader();
  renderCurrentView();
}

function renderHeader(): void {
  headerEl.innerHTML = '';

  const brand = document.createElement('button');
  brand.type = 'button';
  brand.className = 'brand';
  brand.innerHTML = `
    <div class="logo">🚀</div>
    <div>
      <h1>Little Learner Arcade</h1>
      <div class="tag">PLAY • THINK • SHINE!</div>
    </div>
  `;
  brand.addEventListener('click', () => navigate('home'));

  const actions = document.createElement('div');
  actions.className = 'top-actions';

  const rewardsBtn = document.createElement('button');
  rewardsBtn.type = 'button';
  rewardsBtn.className = 'pill-btn';
  rewardsBtn.title = 'Rewards & Stickers';
  rewardsBtn.textContent = `⭐ ${state.starBalance}`;
  const pending = state.claims.filter((c) => c.status === 'pending').length;
  if (pending > 0) {
    const dot = document.createElement('span');
    dot.className = 'notif-dot';
    dot.textContent = String(pending);
    rewardsBtn.appendChild(dot);
  }
  rewardsBtn.addEventListener('click', () => navigate('rewards'));

  const soundBtn = document.createElement('button');
  soundBtn.type = 'button';
  soundBtn.className = 'icon-btn';
  soundBtn.title = 'Toggle sound effects';
  soundBtn.setAttribute('aria-label', 'Toggle sound effects');
  soundBtn.textContent = state.settings.soundOn ? '🔊' : '🔇';
  soundBtn.addEventListener('click', () => {
    updateState({
      ...state,
      settings: { ...state.settings, soundOn: !state.settings.soundOn },
    });
  });

  const voiceBtn = document.createElement('button');
  voiceBtn.type = 'button';
  voiceBtn.className = 'icon-btn';
  voiceBtn.title = 'Toggle spoken voice';
  voiceBtn.setAttribute('aria-label', 'Toggle spoken voice');
  voiceBtn.textContent = state.settings.voiceOn ? '🗣️' : '🔕';
  voiceBtn.addEventListener('click', () => {
    updateState({
      ...state,
      settings: { ...state.settings, voiceOn: !state.settings.voiceOn },
    });
  });

  actions.append(rewardsBtn, soundBtn, voiceBtn);
  headerEl.append(brand, actions);
}

function renderCurrentView(): void {
  if (currentView === 'home') {
    renderHomeView(mainEl, state, activeCategory, {
      onSelectCategory: (cat) => {
        activeCategory = cat;
        renderCurrentView();
      },
      onStartGame: (id) => navigate('game', id),
      onOpenRewards: () => navigate('rewards'),
      onOpenParent: () => navigate('parent'),
    });
    return;
  }

  if (currentView === 'game') {
    const game = getGameById(activeGameId);
    if (!game) {
      navigate('home');
      return;
    }
    mountGameView(mainEl, game, {
      getState: () => state,
      updateState,
      onExitHome: () => navigate('home'),
      onOpenRewards: () => navigate('rewards'),
    });
    return;
  }

  if (currentView === 'rewards') {
    renderRewardsView(mainEl, {
      getState: () => state,
      updateState,
      showToast,
      onExitHome: () => navigate('home'),
      onRerender: () => renderCurrentView(),
    });
    return;
  }

  if (currentView === 'parent') {
    mountParentView(mainEl, {
      getState: () => state,
      updateState,
      showToast,
      onExitHome: () => navigate('home'),
    });
  }
}

renderHeader();
renderCurrentView();
