import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { computeScore } from '../../engine/domain/scoring';
import { createInitialState } from '../../engine/state/game-state';

describe('demo score', () => {
  it('returns zero when nothing has been mined', () => {
    const score = computeScore(createInitialState({ seed: 1 }));
    expect(score.score).toBe(0);
    expect(score.econ).toBe(0);
    expect(score.operational).toBe(0);
  });

  it('reaches 1000 when the 40M profit target and full copper sales are achieved', () => {
    const state = {
      ...createInitialState({ seed: 1 }),
      cashUsd: GAME_CONFIG.initialCashUsd + GAMEPLAY_CONFIG.profitTargetUsd,
      copperMinedTonnes: 100,
      copperSoldTonnes: 100,
    };
    const score = computeScore(state);
    expect(score.profitUsd).toBe(GAMEPLAY_CONFIG.profitTargetUsd);
    expect(score.econ).toBe(1);
    expect(score.operational).toBe(1);
    expect(score.score).toBe(1000);
  });

  it('clamps profit and sold/mined ratio and zeroes economic score on bankruptcy', () => {
    const base = {
      ...createInitialState({ seed: 1 }),
      copperMinedTonnes: 10,
      copperSoldTonnes: 20,
    };
    expect(computeScore({ ...base, cashUsd: -1 }).econ).toBe(0);
    expect(computeScore({ ...base, cashUsd: 10 }).econ).toBe(0);
    expect(computeScore(base).operational).toBe(1);
  });
});
