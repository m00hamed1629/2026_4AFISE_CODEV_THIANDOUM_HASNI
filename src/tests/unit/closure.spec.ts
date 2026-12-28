import { describe, expect, it } from 'vitest';

import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { computeRehabilitationCostUsd } from '../../engine/domain/closure';
import { computeScore } from '../../engine/domain/scoring';
import { createInitialState } from '../../engine/state/game-state';

describe('closure / rehabilitation', () => {
  it('computes rehabilitation cost from accumulated waste', () => {
    expect(computeRehabilitationCostUsd(0)).toBe(0);
    expect(computeRehabilitationCostUsd(30_000)).toBe(
      30_000 * GAMEPLAY_CONFIG.rehabilitationCostUsdPerTonneWaste,
    );
  });

  it('deducts rehabilitation from net result but does not trigger retroactive bankruptcy', () => {
    const state = {
      ...createInitialState({ seed: 1 }),
      tick: 120,
      endReason: 'campaign_complete' as const,
      cashUsd: 8_100_000,
      wasteTonnes: 50_000,
    };
    const score = computeScore(state);
    expect(score.rehabilitationCostUsd).toBe(200_000);
    expect(score.netResultUsd).toBe(-100_000);
    expect(score.profitUsd).toBe(100_000);
    expect(score.bankrupt).toBe(false);
  });

  it('keeps econ at zero on actual bankruptcy', () => {
    const state = {
      ...createInitialState({ seed: 1 }),
      endReason: 'bankrupt' as const,
      cashUsd: -1,
      wasteTonnes: 10_000,
      copperMinedTonnes: 10,
      copperSoldTonnes: 10,
    };
    const score = computeScore(state);
    expect(score.economy).toBe(0);
    expect(score.netResultUsd).toBeLessThan(0);
  });
});
