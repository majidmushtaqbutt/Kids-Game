import { playTone, speak } from '../core/audio';
import {
  claimParentReward,
  purchaseSticker,
  STICKER_CATALOG,
} from '../core/rewards';
import type { SaveState } from '../core/types';
import { burstConfetti } from './confetti';

export interface RewardsViewCallbacks {
  getState: () => SaveState;
  updateState: (next: SaveState) => void;
  showToast: (message: string) => void;
  onExitHome: () => void;
  onRerender: () => void;
}

export function renderRewardsView(
  container: HTMLElement,
  callbacks: RewardsViewCallbacks,
): void {
  const state = callbacks.getState();

  const panel = document.createElement('section');
  panel.className = 'panel';

  const head = document.createElement('div');
  head.className = 'panel-head';
  head.innerHTML = '<h2>🎁 Rewards & Sticker Book</h2>';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'secondary-btn';
  backBtn.textContent = '← Home';
  backBtn.addEventListener('click', callbacks.onExitHome);
  head.appendChild(backBtn);

  // Star balance banner
  const banner = document.createElement('div');
  banner.className = 'balance-banner';
  banner.innerHTML = `
    <div>
      <div style="font-size:12px;letter-spacing:0.8px;opacity:0.85">YOUR SPENDABLE STARS</div>
      <div class="big-stars">⭐ ${state.starBalance}</div>
    </div>
    <div style="font-size:14px">Lifetime earned: ${state.totalStars} ⭐</div>
  `;

  // Real-world family rewards section
  const familyTitle = document.createElement('h3');
  familyTitle.style.color = '#513fa1';
  familyTitle.style.margin = '6px 0 12px';
  familyTitle.textContent = '🏆 Real-Life Family Rewards (Ask Grown-ups!)';

  const familyGrid = document.createElement('div');
  familyGrid.className = 'rewards-grid';

  const activeRewards = state.parentRewards.filter((r) => r.active);
  if (activeRewards.length === 0) {
    familyGrid.innerHTML =
      '<p style="color:#7c72a1">Grown-ups can add custom rewards in the Grown-up Corner.</p>';
  } else {
    activeRewards.forEach((reward) => {
      const card = document.createElement('div');
      card.className = 'reward-card';

      const emoji = document.createElement('div');
      emoji.className = 'reward-emoji';
      emoji.textContent = reward.emoji;

      const title = document.createElement('b');
      title.textContent = reward.title;

      const cost = document.createElement('div');
      cost.className = 'cost-pill';
      cost.textContent = `⭐ ${reward.cost} stars`;

      const canAfford = state.starBalance >= reward.cost;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = canAfford ? 'primary-btn' : 'secondary-btn';
      btn.style.padding = '9px 14px';
      btn.style.fontSize = '13px';
      btn.disabled = !canAfford;
      btn.textContent = canAfford
        ? 'Claim Reward!'
        : `Need ${reward.cost - state.starBalance} more`;

      btn.addEventListener('click', () => {
        const res = claimParentReward(callbacks.getState(), reward.id);
        if (res.ok) {
          callbacks.updateState(res.state);
          playTone('reward');
          burstConfetti(32);
          speak(`Yay! You claimed ${reward.title}! Show this ticket to Mom or Dad!`);
          callbacks.showToast(`🎟️ Ticket created for "${reward.title}"!`);
          callbacks.onRerender();
        }
      });

      card.append(emoji, title, cost, btn);
      familyGrid.appendChild(card);
    });
  }

  // Pending / past reward tickets
  const claimsWrap = document.createElement('div');
  if (state.claims.length > 0) {
    const claimsHeading = document.createElement('h3');
    claimsHeading.style.color = '#513fa1';
    claimsHeading.style.margin = '4px 0 10px';
    claimsHeading.textContent = '🎟️ My Reward Tickets';
    claimsWrap.appendChild(claimsHeading);

    const list = document.createElement('div');
    list.className = 'claims-list';
    state.claims.slice(0, 6).forEach((claim) => {
      const row = document.createElement('div');
      row.className = 'claim-row';
      row.innerHTML = `
        <span><strong>${claim.emoji} ${claim.title}</strong> · ⭐ ${claim.cost}</span>
        <span class="status-tag ${claim.status}">
          ${claim.status === 'pending' ? '⏳ Show Grown-up' : '✅ Enjoyed!'}
        </span>
      `;
      list.appendChild(row);
    });
    claimsWrap.appendChild(list);
  }

  // Collectible stickers section
  const stickerTitle = document.createElement('h3');
  stickerTitle.style.color = '#513fa1';
  stickerTitle.style.margin = '24px 0 12px';
  stickerTitle.textContent = `✨ Collectible Stickers (${state.unlockedStickers.length}/${STICKER_CATALOG.length})`;

  const stickerGrid = document.createElement('div');
  stickerGrid.className = 'rewards-grid';

  STICKER_CATALOG.forEach((sticker) => {
    const owned = state.unlockedStickers.includes(sticker.id);
    const canAfford = state.starBalance >= sticker.cost;

    const card = document.createElement('div');
    card.className = `reward-card${owned ? ' unlocked' : ''}`;

    const emoji = document.createElement('div');
    emoji.className = 'reward-emoji';
    emoji.textContent = owned ? sticker.emoji : '🔒';

    const name = document.createElement('b');
    name.textContent = owned ? sticker.name : `${sticker.theme} Sticker`;

    const cost = document.createElement('div');
    cost.className = 'cost-pill';
    cost.textContent = owned ? 'Unlocked! ✓' : `⭐ ${sticker.cost} stars`;

    card.append(emoji, name, cost);

    if (!owned) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = canAfford ? 'primary-btn' : 'secondary-btn';
      btn.style.padding = '8px 14px';
      btn.style.fontSize = '13px';
      btn.disabled = !canAfford;
      btn.textContent = canAfford ? 'Unlock!' : `Need ${sticker.cost - state.starBalance} more`;
      btn.addEventListener('click', () => {
        const res = purchaseSticker(callbacks.getState(), sticker.id);
        if (res.ok) {
          callbacks.updateState(res.state);
          playTone('reward');
          burstConfetti(26);
          speak(`Awesome! You unlocked ${sticker.name}!`);
          callbacks.showToast(`✨ Unlocked ${sticker.emoji} ${sticker.name}!`);
          callbacks.onRerender();
        }
      });
      card.appendChild(btn);
    }

    stickerGrid.appendChild(card);
  });

  panel.append(head, banner, familyTitle, familyGrid, claimsWrap, stickerTitle, stickerGrid);
  container.innerHTML = '';
  container.appendChild(panel);
}
