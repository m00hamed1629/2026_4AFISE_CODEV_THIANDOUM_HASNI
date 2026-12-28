import { describe, expect, it } from 'vitest';

import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { computeIncidentProbability } from '../../engine/domain/safety';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState, type GameState } from '../../engine/state/game-state';
import { safetySystem } from '../../engine/systems/safety';
import { createTickContext } from '../../engine/sim/tick';

describe('safety', () => {
  it('computes zero risk when no blocks are extracted', () => {
    expect(computeIncidentProbability(0, 0)).toBe(0);
    expect(computeIncidentProbability(0, 2)).toBe(0);
  });

  it('increases risk with extraction cadence and reduces it with prevention', () => {
    const low = computeIncidentProbability(1, 0);
    const high = computeIncidentProbability(3, 0);
    const prevented = computeIncidentProbability(3, 2);
    expect(high).toBeGreaterThan(low);
    expect(prevented).toBeLessThan(high);
    expect(high).toBeCloseTo(GAMEPLAY_CONFIG.incidentBaseProbabilityPerDay, 8);
  });

  it('applies prevention cost and can trigger a seeded incident', () => {
    let state = createInitialState({ seed: 1 });
    state = { ...state, blocksExtractedToday: 3, safetyBudgetLevel: 0, cashUsd: 1_000_000 };
    const ctx = { ...createTickContext(state), tick: 0, seed: 1 };
    // find a tick/seed that triggers; deterministic search small range
    let triggered = null as null | typeof state;
    for (let tick = 0; tick < 200; tick += 1) {
      const next = safetySystem(state, { ...ctx, tick });
      if (next.incidentCount === 1) {
        triggered = next;
        break;
      }
    }
    expect(triggered).not.toBeNull();
    if (!triggered) return;
    expect(triggered.cashUsd).toBe(1_000_000 - GAMEPLAY_CONFIG.incidentCostUsd);
  });

  it('charges prevention cost even when no incident happens', () => {
    const state: GameState = {
      ...createInitialState({ seed: 1 }),
      blocksExtractedToday: 0,
      safetyBudgetLevel: 2,
      cashUsd: 1_000_000,
    };
    const next = safetySystem(state, { ...createTickContext(state), tick: 5, seed: 1 });
    expect(next.incidentCount).toBe(0);
    expect(next.cashUsd).toBe(1_000_000 - GAMEPLAY_CONFIG.safetyBudgetReinforcedCostUsdPerDay);
  });

  it('accepts SET_SAFETY_BUDGET command', () => {
    const result = applyCommand(createInitialState({ seed: 1 }), {
      type: 'SET_SAFETY_BUDGET',
      level: 2,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.state.safetyBudgetLevel).toBe(2);
  });
});
