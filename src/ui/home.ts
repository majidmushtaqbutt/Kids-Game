import { getGamesByCategory } from '../core/registry';
import type { GameCategory, SaveState } from '../core/types';
import { CATEGORY_META } from './icons';

export interface HomeViewHandlers {
  onSelectCategory: (cat: GameCategory | 'all') => void;
  onStartGame: (gameId: string) => void;
  onOpenRewards: () => void;
  onOpenParent: () => void;
}

export function renderHomeView(
  container: HTMLElement,
  state: SaveState,
  activeCategory: GameCategory | 'all',
  handlers: HomeViewHandlers,
): void {
  container.innerHTML = '';

  // Hero banner
  const hero = document.createElement('section');
  hero.className = 'hero';

  const heroInner = document.createElement('div');
  heroInner.className = 'hero-inner';

  const heroCopy = document.createElement('div');
  const greeting = document.createElement('h2');
  greeting.textContent = `Hey, ${state.settings.childName}! 👋`;

  const sub = document.createElement('p');
  sub.textContent = `Solve fun puzzles up to ${state.settings.maxNumber} and earn stars for awesome rewards!`;

  const ctaRow = document.createElement('div');
  ctaRow.className = 'hero-cta-row';

  const rewardsBtn = document.createElement('button');
  rewardsBtn.type = 'button';
  rewardsBtn.className = 'primary-btn';
  rewardsBtn.textContent = `🎁 Visit Rewards (${state.starBalance} ⭐)`;
  rewardsBtn.addEventListener('click', handlers.onOpenRewards);
  ctaRow.appendChild(rewardsBtn);

  heroCopy.append(greeting, sub, ctaRow);

  const mascot = document.createElement('div');
  mascot.className = 'mascot';
  mascot.textContent = '🦊';

  heroInner.append(heroCopy, mascot);
  hero.appendChild(heroInner);

  // Stats row
  const stats = document.createElement('div');
  stats.className = 'stats-row';
  const statItems = [
    { ico: '⭐', value: state.starBalance, label: 'STAR BALANCE' },
    { ico: '🏆', value: state.bestStreak, label: 'BEST STREAK' },
    { ico: '🎯', value: state.totalPlayed, label: 'PUZZLES SOLVED' },
    { ico: '🏅', value: state.unlockedStickers.length, label: 'STICKERS' },
  ];
  statItems.forEach((s) => {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = `<span class="ico">${s.ico}</span><div><strong>${s.value}</strong><small>${s.label}</small></div>`;
    stats.appendChild(card);
  });

  // Category tabs
  const tabs = document.createElement('div');
  tabs.className = 'category-tabs';
  const visibleCats: Array<GameCategory | 'all'> = ['all', 'matching', 'math', 'logic', 'words'];
  visibleCats.forEach((cat) => {
    const meta = CATEGORY_META[cat];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tab-btn${activeCategory === cat ? ' active' : ''}`;
    btn.textContent = `${meta.emoji} ${meta.label}`;
    btn.addEventListener('click', () => handlers.onSelectCategory(cat));
    tabs.appendChild(btn);
  });

  // Games grid
  const heading = document.createElement('div');
  heading.className = 'section-title';
  const games = getGamesByCategory(activeCategory);
  heading.innerHTML = `<span>Choose your adventure ✨</span><small style="font-size:12px;color:#7d73a1">${games.length} games ready</small>`;

  const grid = document.createElement('div');
  grid.className = 'games-grid';

  games.forEach((game) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'game-card';
    card.style.setProperty('--card-accent', game.accent);

    if (game.badge) {
      const badge = document.createElement('span');
      badge.className = 'card-badge';
      badge.textContent = game.badge;
      card.appendChild(badge);
    }

    const iconWrap = document.createElement('span');
    iconWrap.className = 'emoji-bubble';
    iconWrap.textContent = game.icon;

    const title = document.createElement('b');
    title.textContent = game.shortTitle;

    const desc = document.createElement('small');
    desc.textContent = game.subtitle;

    card.append(iconWrap, title, desc);

    const gameStats = state.perGame[game.id];
    if (gameStats && gameStats.played > 0) {
      const acc = Math.round((gameStats.correct / gameStats.played) * 100);
      const pill = document.createElement('span');
      pill.className = 'card-accuracy';
      pill.textContent = `✓ ${acc}% (${gameStats.played} played)`;
      card.appendChild(pill);
    }

    card.addEventListener('click', () => handlers.onStartGame(game.id));
    grid.appendChild(card);
  });

  // Footer
  const footer = document.createElement('div');
  footer.className = 'home-footer';
  footer.innerHTML =
    'Made for curious little minds 💜 · Safe, ad-free & saved on this device';

  const parentBtn = document.createElement('button');
  parentBtn.type = 'button';
  parentBtn.className = 'secondary-btn';
  parentBtn.style.width = '100%';
  parentBtn.style.marginTop = '8px';
  const pendingCount = state.claims.filter((c) => c.status === 'pending').length;
  parentBtn.textContent =
    pendingCount > 0
      ? `👨‍👩‍👧 Grown-up Corner (${pendingCount} reward claim${pendingCount > 1 ? 's' : ''} waiting!)`
      : '👨‍👩‍👧 Grown-up Corner (Progress, Difficulty & Rewards)';
  parentBtn.addEventListener('click', handlers.onOpenParent);

  container.append(hero, stats, tabs, heading, grid, footer, parentBtn);
}
