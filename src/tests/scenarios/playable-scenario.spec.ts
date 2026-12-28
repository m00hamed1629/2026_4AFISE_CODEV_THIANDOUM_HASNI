import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { getSurfaceBlock, isOreGrade } from '../../engine/domain/deposit';
import { computeScore } from '../../engine/domain/scoring';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState, type GameState } from '../../engine/state/game-state';

type Policy = 'golden' | 'naive' | 'idle';

function pickColumns(state: GameState, policy: Policy): Array<{ x: number; y: number }> {
  if (policy === 'idle' || (policy === 'golden' && state.plantDownDays > 0)) return [];
  const size = GAMEPLAY_CONFIG.gridSize;
  const candidates: Array<{ x: number; y: number; grade: number }> = [];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const surface = getSurfaceBlock(state.seed, state.extractedByColumn, x, y);
      if (!surface) continue;
      if (policy === 'golden' && !isOreGrade(surface.gradePct)) continue;
      candidates.push({ x, y, grade: surface.gradePct });
    }
  }

  if (policy === 'naive') {
    return candidates
      .slice(0, GAMEPLAY_CONFIG.maxBlocksExtractedPerDay)
      .map(({ x, y }) => ({ x, y }));
  }
  candidates.sort((a, b) => b.grade - a.grade || a.y - b.y || a.x - b.x);
  // Golden play matches the plant throughput instead of over-mining.
  const plantBlocksPerDay = Math.floor(
    GAMEPLAY_CONFIG.plantCapacityTonnesPerDay / GAMEPLAY_CONFIG.blockTonnes,
  );
  return candidates.slice(0, plantBlocksPerDay).map(({ x, y }) => ({ x, y }));
}

function runScenario(policy: Policy, seed: number): GameState {
  let state = createInitialState({ seed });
  while (state.endReason === null && state.tick < GAME_CONFIG.campaignDays) {
    if (policy !== 'idle') {
      const sale = applyCommand(state, { type: 'SELL_CONCENTRATE' });
      if (sale.ok) state = sale.state;
    }
    for (const { x, y } of pickColumns(state, policy)) {
      const result = applyCommand(state, { type: 'EXTRACT_BLOCK', x, y });
      if (!result.ok) break;
      state = result.state;
    }
    const advanced = applyCommand(state, { type: 'ADVANCE_DAYS', days: 1 });
    if (!advanced.ok) break;
    state = advanced.state;
  }
  return state;
}

describe('playable 3h scenario', () => {
  it('lets a disciplined player reach the 40M profit target and full economic score', () => {
    const state = runScenario('golden', 42);
    const score = computeScore(state);

    expect(state.endReason).toBe('campaign_complete');
    expect(score.profitUsd).toBeGreaterThanOrEqual(GAMEPLAY_CONFIG.profitTargetUsd);
    expect(score.econ).toBe(1);
    expect(score.score).toBeGreaterThanOrEqual(900);
    expect(state.oreStockTonnes).toBe(0);
  });

  it('keeps the target non-trivial: naive play on seed 7 misses full Econ', () => {
    const golden = computeScore(runScenario('golden', 7));
    const naive = computeScore(runScenario('naive', 7));

    expect(golden.profitUsd).toBeGreaterThanOrEqual(GAMEPLAY_CONFIG.profitTargetUsd);
    expect(naive.profitUsd).toBeLessThan(GAMEPLAY_CONFIG.profitTargetUsd);
    expect(naive.econ).toBeLessThan(1);
    expect(naive.score).toBeLessThan(golden.score);
  });

  it('scores zero for an idle campaign', () => {
    const state = runScenario('idle', 42);
    expect(computeScore(state).score).toBe(0);
  });
});
