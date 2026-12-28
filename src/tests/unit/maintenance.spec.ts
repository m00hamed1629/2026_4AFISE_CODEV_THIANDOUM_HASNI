import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { rng } from '../../engine/core/rng';
import {
  getBreakdownProbabilityPerDay,
  getMaintenanceDailyCostUsd,
} from '../../engine/domain/maintenance';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState, type GameState } from '../../engine/state/game-state';
import { createSave, deserializeSave, saveToJson } from '../../engine/state/save';
import { selectOperations } from '../../engine/state/selectors';
import { applyTick, createTickContext } from '../../engine/sim/tick';

function seedWithRoll(tick: number, predicate: (roll: number) => boolean): number {
  for (let seed = 0; seed < 20_000; seed += 1) {
    if (predicate(rng(seed, 'incidents', tick, 0))) return seed;
  }
  throw new Error('No matching seed found');
}

function withMaintenance(state: GameState, enabled: boolean): GameState {
  const result = applyCommand(state, { type: 'SET_PREVENTIVE_MAINTENANCE', enabled });
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

function runCampaign(seed: number, enabled: boolean): { breakdowns: number; downDays: number } {
  let state = withMaintenance(createInitialState({ seed, cashUsd: 100_000_000 }), enabled);
  let downDays = 0;
  for (let day = 0; day < GAME_CONFIG.campaignDays; day += 1) {
    state = applyTick(state, createTickContext(state));
    if (state.plantDownDays > 0) downDays += 1;
  }
  return { breakdowns: state.breakdownCount, downDays };
}

describe('preventive maintenance', () => {
  it('lowers breakdown probability and charges a daily cost only when enabled', () => {
    const c = GAMEPLAY_CONFIG;
    const corrective = getBreakdownProbabilityPerDay(false);
    const preventive = getBreakdownProbabilityPerDay(true);
    expect(corrective).toBe(c.breakdownProbabilityPerDay);
    expect(preventive).toBeCloseTo(
      c.breakdownProbabilityPerDay * (1 - c.preventiveMaintenanceBreakdownReduction),
      8,
    );
    expect(preventive).toBeLessThan(corrective);
    expect(getMaintenanceDailyCostUsd(false)).toBe(0);
    expect(getMaintenanceDailyCostUsd(true)).toBe(c.preventiveMaintenanceCostUsdPerDay);
  });

  it('accepts SET_PREVENTIVE_MAINTENANCE and rejects invalid flags', () => {
    const state = createInitialState({ seed: 42 });
    const enabled = applyCommand(state, { type: 'SET_PREVENTIVE_MAINTENANCE', enabled: true });
    expect(enabled.ok).toBe(true);
    if (enabled.ok) {
      expect(enabled.state.preventiveMaintenanceEnabled).toBe(true);
      expect(enabled.state).not.toBe(state);
    }
    expect(state.preventiveMaintenanceEnabled).toBe(false);

    const invalid = applyCommand(state, {
      type: 'SET_PREVENTIVE_MAINTENANCE',
      enabled: 'yes',
    } as never);
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.code).toBe('INVALID_MAINTENANCE');
      expect(invalid.state).toBe(state);
    }
  });

  it('charges the daily program even when no breakdown occurs', () => {
    const c = GAMEPLAY_CONFIG;
    const seed = seedWithRoll(0, (roll) => roll >= c.breakdownProbabilityPerDay);
    const base = createInitialState({ seed });
    const withProgram = withMaintenance(base, true);

    const correctiveTick = applyTick(base, createTickContext(base));
    const preventiveTick = applyTick(withProgram, createTickContext(withProgram));

    expect(correctiveTick.breakdownCount).toBe(0);
    expect(preventiveTick.breakdownCount).toBe(0);
    expect(correctiveTick.cashUsd).toBeCloseTo(base.cashUsd - c.fixedCostUsdPerDay, 6);
    expect(preventiveTick.cashUsd).toBeCloseTo(
      base.cashUsd - c.preventiveMaintenanceCostUsdPerDay - c.fixedCostUsdPerDay,
      6,
    );
  });

  it('avoids a breakdown that corrective-only play would suffer on the same random draw', () => {
    const c = GAMEPLAY_CONFIG;
    const preventiveProbability = getBreakdownProbabilityPerDay(true);
    const seed = seedWithRoll(
      0,
      (roll) => roll >= preventiveProbability && roll < c.breakdownProbabilityPerDay,
    );
    const base = createInitialState({ seed });
    const withProgram = withMaintenance(base, true);

    const correctiveTick = applyTick(base, createTickContext(base));
    const preventiveTick = applyTick(withProgram, createTickContext(withProgram));

    expect(correctiveTick.breakdownCount).toBe(1);
    expect(correctiveTick.plantDownDays).toBe(c.breakdownDurationDays);
    expect(preventiveTick.breakdownCount).toBe(0);
    expect(preventiveTick.plantDownDays).toBe(0);
    expect(preventiveTick.cashUsd).toBeCloseTo(
      base.cashUsd - c.preventiveMaintenanceCostUsdPerDay - c.fixedCostUsdPerDay,
      6,
    );
  });

  it('reduces breakdowns and increases plant availability over a full campaign', () => {
    let selected: {
      seed: number;
      corrective: { breakdowns: number; downDays: number };
      preventive: { breakdowns: number; downDays: number };
    } | null = null;
    for (let seed = 0; seed < 200 && selected === null; seed += 1) {
      const corrective = runCampaign(seed, false);
      const preventive = runCampaign(seed, true);
      if (corrective.breakdowns > preventive.breakdowns) {
        selected = { seed, corrective, preventive };
      }
    }
    expect(selected).not.toBeNull();
    if (!selected) return;
    expect(selected.preventive.breakdowns).toBeLessThan(selected.corrective.breakdowns);
    expect(selected.preventive.downDays).toBeLessThan(selected.corrective.downDays);
  });

  it('exposes maintenance state in selectors and saves it', () => {
    const state = withMaintenance(createInitialState({ seed: 42 }), true);
    const ops = selectOperations(state);
    expect(ops.preventiveMaintenanceEnabled).toBe(true);
    expect(ops.maintenanceDailyCostUsd).toBe(GAMEPLAY_CONFIG.preventiveMaintenanceCostUsdPerDay);
    expect(ops.breakdownRiskPct).toBeCloseTo(getBreakdownProbabilityPerDay(true) * 100, 8);

    const loaded = deserializeSave(saveToJson(createSave(state)));
    expect(loaded.state.preventiveMaintenanceEnabled).toBe(true);
    expect(loaded.state).toEqual(state);
  });
});
