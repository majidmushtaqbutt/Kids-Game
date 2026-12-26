import type { ParentReward, RewardClaim, SaveState, StickerDef } from './types';

export const STICKER_CATALOG: readonly StickerDef[] = [
  { id: 'rocket', name: 'Rocket Hero', emoji: '🚀', cost: 5, theme: 'Space' },
  { id: 'dino', name: 'Happy Dino', emoji: '🦕', cost: 8, theme: 'Dino' },
  { id: 'unicorn', name: 'Star Unicorn', emoji: '🦄', cost: 10, theme: 'Magic' },
  { id: 'dolphin', name: 'Ocean Pal', emoji: '🐬', cost: 12, theme: 'Ocean' },
  { id: 'robot', name: 'Clever Bot', emoji: '🤖', cost: 15, theme: 'Tech' },
  { id: 'rainbow', name: 'Rainbow Gem', emoji: '🌈', cost: 18, theme: 'Sky' },
  { id: 'crown', name: 'Genius Crown', emoji: '👑', cost: 25, theme: 'Royal' },
  { id: 'astronaut', name: 'Moon Explorer', emoji: '🧑‍🚀', cost: 30, theme: 'Space' },
];

export const DEFAULT_PARENT_REWARDS: readonly ParentReward[] = [
  { id: 'story', title: 'Extra Bedtime Story', emoji: '📚', cost: 15, active: true },
  { id: 'snack', title: 'Pick a Favorite Snack', emoji: '🍦', cost: 25, active: true },
  { id: 'park', title: 'Extra Park / Play Time', emoji: '🛝', cost: 40, active: true },
  { id: 'movie', title: 'Family Movie Night Pick', emoji: '🎬', cost: 60, active: true },
];

export function purchaseSticker(
  state: SaveState,
  stickerId: string,
): { ok: true; state: SaveState } | { ok: false; reason: 'not-found' | 'already-owned' | 'insufficient-stars' } {
  const sticker = STICKER_CATALOG.find((s) => s.id === stickerId);
  if (!sticker) return { ok: false, reason: 'not-found' };
  if (state.unlockedStickers.includes(stickerId)) return { ok: false, reason: 'already-owned' };
  if (state.starBalance < sticker.cost) return { ok: false, reason: 'insufficient-stars' };

  return {
    ok: true,
    state: {
      ...state,
      starBalance: state.starBalance - sticker.cost,
      unlockedStickers: [...state.unlockedStickers, stickerId],
    },
  };
}

export function claimParentReward(
  state: SaveState,
  rewardId: string,
  nowIso = new Date().toISOString(),
): { ok: true; state: SaveState; claim: RewardClaim } | { ok: false; reason: 'not-found' | 'inactive' | 'insufficient-stars' } {
  const reward = state.parentRewards.find((r) => r.id === rewardId);
  if (!reward) return { ok: false, reason: 'not-found' };
  if (!reward.active) return { ok: false, reason: 'inactive' };
  if (state.starBalance < reward.cost) return { ok: false, reason: 'insufficient-stars' };

  const claim: RewardClaim = {
    id: `claim-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    rewardId: reward.id,
    title: reward.title,
    emoji: reward.emoji,
    cost: reward.cost,
    claimedAt: nowIso,
    status: 'pending',
  };

  return {
    ok: true,
    claim,
    state: {
      ...state,
      starBalance: state.starBalance - reward.cost,
      claims: [claim, ...state.claims],
    },
  };
}

export function markClaimGiven(state: SaveState, claimId: string): SaveState {
  return {
    ...state,
    claims: state.claims.map((c) => (c.id === claimId ? { ...c, status: 'given' } : c)),
  };
}

export function refundClaim(state: SaveState, claimId: string): SaveState {
  const target = state.claims.find((c) => c.id === claimId);
  if (!target || target.status === 'given') return state;
  return {
    ...state,
    starBalance: state.starBalance + target.cost,
    claims: state.claims.filter((c) => c.id !== claimId),
  };
}

export function addParentReward(
  state: SaveState,
  title: string,
  emoji: string,
  cost: number,
): SaveState {
  const cleanTitle = title.trim().slice(0, 40);
  if (!cleanTitle) return state;

  const reward: ParentReward = {
    id: `reward-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    emoji: emoji.trim().slice(0, 4) || '🎁',
    cost: Math.max(1, Math.min(500, Math.round(cost))),
    active: true,
  };

  return {
    ...state,
    parentRewards: [...state.parentRewards, reward],
  };
}

export function removeParentReward(state: SaveState, rewardId: string): SaveState {
  return {
    ...state,
    parentRewards: state.parentRewards.filter((r) => r.id !== rewardId),
  };
}

export function grantBonusStars(state: SaveState, amount: number): SaveState {
  const bonus = Math.max(1, Math.min(100, Math.round(amount)));
  return {
    ...state,
    totalStars: state.totalStars + bonus,
    starBalance: state.starBalance + bonus,
  };
}
