import { describe, expect, it } from 'vitest';

import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { rng } from '../../engine/core/rng';
import { applyTick, createTickContext } from '../../engine/sim/tick';
import { createInitialState } from '../../engine/state/game-state';

function seedWithRoll(tick: number, predicate: (roll: number) => boolean): number {
  for (let seed = 0; seed < 10_000; seed += 1) {
    if (predicate(rng(seed, 'incidents', tick, 0))) return seed;
  }
  throw new Error('No matching seed found');
}

describe('operations and incidents', () => {
  it('processes up to plant capacity, recovers copper and charges processing plus fixed cost', () => {
    const c = GAMEPLAY_CONFIG;
    const seed = seedWithRoll(0, (r) => r >= c.breakdownProbabilityPerDay);
    const base = createInitialState({ seed });
    const state = { ...base, oreStockTonnes: 30_000, oreStockCuTonnes: 135 }; // 0,45 % Cu

    const next = applyTick(state, createTickContext(state));
    const feedTonnes = c.plantCapacityTonnesPerDay;
    const feedCu = 90;
    const recoveredCu = feedCu * c.copperRecovery;

    expect(next.tick).toBe(1);
    expect(next.oreStockTonnes).toBeCloseTo(10_000, 8);
    expect(next.oreStockCuTonnes).toBeCloseTo(45, 8);
    expect(next.concentrateCuTonnes).toBeCloseTo(recoveredCu, 8);
    expect(next.concentrateTonnes).toBeCloseTo(recoveredCu / (c.concentrateGradePct / 100), 8);
    expect(next.cashUsd).toBeCloseTo(
      state.cashUsd -
        feedTonnes * c.processingCostUsdPerTonne -
        c.fixedCostUsdPerDay,
      6,
    );
  });

  it('charges only fixed costs when the ore stock is empty', () => {
    const c = GAMEPLAY_CONFIG;
    const seed = seedWithRoll(0, (r) => r >= c.breakdownProbabilityPerDay);
    const state = createInitialState({ seed });
    const next = applyTick(state, createTickContext(state));

    expect(next.concentrateTonnes).toBe(0);
    expect(next.cashUsd).toBe(state.cashUsd - c.fixedCostUsdPerDay);
  });

  it('stops processing during a breakdown and resumes after the countdown', () => {
    const c = GAMEPLAY_CONFIG;
    const seed = seedWithRoll(0, (r) => r < c.breakdownProbabilityPerDay);
    const base = createInitialState({ seed });
    const state = {
      ...base,
      oreStockTonnes: 60_000,
      oreStockCuTonnes: 270,
    };

    const day1 = applyTick(state, createTickContext(state));
    expect(day1.plantDownDays).toBe(c.breakdownDurationDays);
    expect(day1.breakdownCount).toBe(1);
    expect(day1.concentrateTonnes).toBe(0);
    expect(day1.oreStockTonnes).toBe(state.oreStockTonnes);
    expect(day1.cashUsd).toBeCloseTo(
      state.cashUsd - c.breakdownRepairCostUsd - c.fixedCostUsdPerDay,
      6,
    );

    const day2 = applyTick(day1, createTickContext(day1));
    expect(day2.plantDownDays).toBe(1);
    expect(day2.concentrateTonnes).toBe(0);

    const day3 = applyTick(day2, createTickContext(day2));
    expect(day3.plantDownDays).toBe(0);
    expect(day3.concentrateTonnes).toBeGreaterThan(0);
  });

  it('ends the game on bankruptcy when daily costs exceed cash', () => {
    const c = GAMEPLAY_CONFIG;
    const seed = seedWithRoll(0, (r) => r >= c.breakdownProbabilityPerDay);
    const state = { ...createInitialState({ seed }), cashUsd: c.fixedCostUsdPerDay / 2 };

    const next = applyTick(state, createTickContext(state));
    expect(next.endReason).toBe('bankrupt');
    expect(next.cashUsd).toBeLessThan(0);
    expect(applyTick(next, createTickContext(next))).toBe(next);
  });
});
