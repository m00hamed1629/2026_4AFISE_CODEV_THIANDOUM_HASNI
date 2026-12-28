import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { computeScore } from '../../engine/domain/scoring';
import { createInitialState, type GameState } from '../../engine/state/game-state';

function activeState(
  overrides: Partial<GameState> = {},
  extractedBlocks: number = GAMEPLAY_CONFIG.activityReferenceBlocks,
): GameState {
  const base = createInitialState({ seed: 1 });
  const extractedByColumn = [...base.extractedByColumn];
  for (let i = 0; i < extractedBlocks; i += 1) {
    extractedByColumn[i] = 1;
  }
  return {
    ...base,
    extractedByColumn,
    cashUsd: GAME_CONFIG.initialCashUsd + GAMEPLAY_CONFIG.profitTargetUsd,
    copperMinedTonnes: 100,
    copperSoldTonnes: 100,
    ...overrides,
  };
}

describe('demo score', () => {
  it('returns zero when nothing has been mined', () => {
    const score = computeScore(createInitialState({ seed: 1 }));
    expect(score.score).toBe(0);
    expect(score.economy).toBe(0);
    expect(score.exploitation).toBe(0);
    expect(score.safety).toBe(0);
    expect(score.environment).toBe(0);
  });

  it('reaches 1000 on full profit, sales, safety and low waste intensity', () => {
    const score = computeScore(activeState());
    expect(score.profitUsd).toBe(GAMEPLAY_CONFIG.profitTargetUsd);
    expect(score.economy).toBe(1);
    expect(score.exploitation).toBe(1);
    expect(score.safety).toBe(1);
    expect(score.environment).toBe(1);
    expect(score.score).toBe(1000);
  });

  it('clamps profit and sold/mined ratio and zeroes economic score on bankruptcy', () => {
    const base = activeState({ copperMinedTonnes: 10, copperSoldTonnes: 20 });
    expect(computeScore({ ...base, cashUsd: -1 }).economy).toBe(0);
    expect(computeScore(activeState({ cashUsd: 10 })).economy).toBe(0);
    expect(computeScore(base).exploitation).toBe(1);
  });

  it('gives full environment component at 150 t/t and zero at 400 t/t or above', () => {
    // 100 t Cu sold => 15 000 t of waste + tailings = 150 t/t
    expect(
      computeScore(activeState({ wasteTonnes: 10_000, tailingsTonnes: 5_000 })).environment,
    ).toBe(1);
    // 40 000 t of waste + tailings = 400 t/t
    expect(
      computeScore(activeState({ wasteTonnes: 30_000, tailingsTonnes: 10_000 })).environment,
    ).toBe(0);
    expect(
      computeScore(activeState({ wasteTonnes: 40_000, tailingsTonnes: 10_000 })).environment,
    ).toBe(0);
    // 27 500 t of waste + tailings = 275 t/t => halfway between 150 and 400
    expect(
      computeScore(activeState({ wasteTonnes: 20_000, tailingsTonnes: 7_500 })).environment,
    ).toBeCloseTo(0.5, 8);
  });

  it('scales environment and safety by activity and zeroes environment without copper sales', () => {
    const halfActivity = activeState();
    const columns = [...halfActivity.extractedByColumn];
    for (
      let i = GAMEPLAY_CONFIG.activityReferenceBlocks / 2;
      i < GAMEPLAY_CONFIG.activityReferenceBlocks;
      i += 1
    ) {
      columns[i] = 0;
    }
    const low = { ...halfActivity, extractedByColumn: columns, copperSoldTonnes: 0 };
    expect(computeScore(low).environment).toBe(0);
    expect(computeScore(low).activity).toBe(0.5);
    expect(computeScore({ ...halfActivity, extractedByColumn: columns }).environment).toBe(0.5);
    expect(computeScore({ ...halfActivity, extractedByColumn: columns }).safety).toBe(0.5);
  });

  it('degrades safety with incidents per 100 extracted blocks', () => {
    // 100 blocks extracted (activity capped at 1), 1 incident = 1 per 100 blocks
    expect(computeScore(activeState({ incidentCount: 1 }, 100)).safety).toBeCloseTo(0.5, 8);
    expect(computeScore(activeState({ incidentCount: 2 }, 100)).safety).toBe(0);
  });
});
