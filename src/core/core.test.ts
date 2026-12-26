import { describe, expect, it } from 'vitest';
import { advanceSession, createSession, getProgressPercent, recordAttempt } from './engine';
import {
  addParentReward,
  claimParentReward,
  grantBonusStars,
  markClaimGiven,
  purchaseSticker,
  refundClaim,
} from './rewards';
import { createDefaultState, exportStateJson, importStateJson, normalizeSaveState } from './storage';

describe('storage & migration', () => {
  it('migrates legacy single-file progress cleanly', () => {
    const migrated = normalizeSaveState({ stars: 14, best: 6, played: 20 });
    expect(migrated.totalStars).toBe(14);
    expect(migrated.starBalance).toBe(14);
    expect(migrated.bestStreak).toBe(6);
    expect(migrated.totalPlayed).toBe(20);
    expect(migrated.settings.soundOn).toBe(true);
  });

  it('round-trips JSON export and import', () => {
    const state = grantBonusStars(createDefaultState(), 12);
    const json = exportStateJson(state);
    const restored = importStateJson(json);
    expect(restored.starBalance).toBe(12);
    expect(restored.totalStars).toBe(12);
  });
});

describe('session engine & gentle retry', () => {
  it('gives retry hint on first wrong attempt and reveals on second', () => {
    let session = createSession('count', 5);
    let save = createDefaultState();

    const firstWrong = recordAttempt(session, save, false, 2);
    expect(firstWrong.outcome).toBe('retry');
    expect(firstWrong.session.resolved).toBe(false);
    expect(firstWrong.save.totalPlayed).toBe(0);

    const secondWrong = recordAttempt(firstWrong.session, firstWrong.save, false, 2);
    expect(secondWrong.outcome).toBe('reveal');
    expect(secondWrong.session.resolved).toBe(true);
    expect(secondWrong.save.totalPlayed).toBe(1);
    expect(secondWrong.save.starBalance).toBe(0);
  });

  it('awards 2 stars first try and 1 star on retry success', () => {
    const s1 = createSession('add', 5);
    const r1 = recordAttempt(s1, createDefaultState(), true, 2);
    expect(r1.outcome).toBe('correct-first');
    expect(r1.starsAdded).toBe(2);
    expect(r1.save.starBalance).toBe(2);

    const s2 = createSession('add', 5);
    const wrong = recordAttempt(s2, r1.save, false, 2);
    const retryOk = recordAttempt(wrong.session, wrong.save, true, 2);
    expect(retryOk.outcome).toBe('correct-retry');
    expect(retryOk.starsAdded).toBe(1);
    expect(retryOk.save.starBalance).toBe(3);
  });

  it('progress bar reaches 100% smoothly on last question without wrapping to 0%', () => {
    let session = createSession('count', 2);
    expect(getProgressPercent(session)).toBe(0);

    const q1 = recordAttempt(session, createDefaultState(), true, 2);
    expect(getProgressPercent(q1.session)).toBe(50);

    session = advanceSession(q1.session);
    const q2 = recordAttempt(session, q1.save, true, 2);
    expect(getProgressPercent(q2.session)).toBe(100);

    const done = advanceSession(q2.session);
    expect(done.complete).toBe(true);
  });
});

describe('stickers & parent rewards system', () => {
  it('unlocks stickers only when star balance is enough', () => {
    let state = createDefaultState();
    const fail = purchaseSticker(state, 'rocket');
    expect(fail.ok).toBe(false);

    state = grantBonusStars(state, 10);
    const ok = purchaseSticker(state, 'rocket');
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.state.starBalance).toBe(5);
      expect(ok.state.totalStars).toBe(10); // lifetime earned never decreases
      expect(ok.state.unlockedStickers).toContain('rocket');
    }
  });

  it('supports adding, claiming, refunding, and approving real-world rewards', () => {
    let state = grantBonusStars(createDefaultState(), 30);
    state = addParentReward(state, 'Trip to Zoo', '🦁', 20);
    const added = state.parentRewards[state.parentRewards.length - 1];

    const claimed = claimParentReward(state, added.id, '2026-12-26T12:00:00Z');
    expect(claimed.ok).toBe(true);
    if (!claimed.ok) return;

    expect(claimed.state.starBalance).toBe(10);
    expect(claimed.state.claims[0].status).toBe('pending');

    // Refund returns stars
    const refunded = refundClaim(claimed.state, claimed.claim.id);
    expect(refunded.starBalance).toBe(30);
    expect(refunded.claims.length).toBe(0);

    // Claim again and mark given
    const claimedAgain = claimParentReward(refunded, added.id);
    expect(claimedAgain.ok).toBe(true);
    if (!claimedAgain.ok) return;
    const given = markClaimGiven(claimedAgain.state, claimedAgain.claim.id);
    expect(given.claims[0].status).toBe('given');
  });
});
