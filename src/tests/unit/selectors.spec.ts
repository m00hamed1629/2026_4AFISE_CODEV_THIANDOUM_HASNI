import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { getCopperPriceUsdPerTonne } from '../../engine/domain/market';
import { createInitialState } from '../../engine/state/game-state';
import { applyTick, createTickContext } from '../../engine/sim/tick';
import {
  selectCash,
  selectDate,
  selectHud,
  selectMineGrid,
  selectOperations,
  selectProgress,
} from '../../engine/state/selectors';

describe('selectors', () => {
  it('derives date and cash from state', () => {
    const state = createInitialState({ seed: 42, cashUsd: 123 });
    expect(selectDate(state)).toBe('2027-01-01');
    expect(selectCash(state)).toBe(123);
  });

  it('reflects tick progression', () => {
    let state = createInitialState({ seed: 1 });
    state = applyTick(state, createTickContext(state));
    expect(selectDate(state)).toBe('2027-01-02');
    expect(selectProgress(state)).toBeCloseTo(1 / GAME_CONFIG.campaignDays, 8);
  });

  it('memoizes derived values by state reference', () => {
    const state = createInitialState({ seed: 2 });
    const hudA = selectHud(state);
    const hudB = selectHud(state);
    expect(hudB).toBe(hudA);
    expect(selectMineGrid(state)).toBe(selectMineGrid(state));
    expect(selectOperations(state)).toBe(selectOperations(state));

    const next = applyTick(state, createTickContext(state));
    const hudC = selectHud(next);
    expect(hudC).not.toBe(hudA);
    expect(hudC.tick).toBe(1);
  });

  it('builds a HUD view model without mutating state', () => {
    const state = createInitialState({ seed: 7 });
    const frozen = structuredClone(state);
    const hud = selectHud(state);
    expect(hud).toMatchObject({
      tick: 0,
      date: '2027-01-01',
      cashUsd: GAME_CONFIG.initialCashUsd,
      companyName: GAME_CONFIG.defaultCompanyName,
      seed: 7,
      extractionUsedToday: 0,
      extractionLimitPerDay: GAMEPLAY_CONFIG.maxBlocksExtractedPerDay,
      cutoffGradePct: GAMEPLAY_CONFIG.defaultCutoffGradePct,
      isEnded: false,
    });
    expect(state).toEqual(frozen);
  });

  it('exposes the full surface grid and market/plant view models', () => {
    const state = createInitialState({ seed: 7 });
    const grid = selectMineGrid(state);
    expect(grid.size).toBe(GAMEPLAY_CONFIG.gridSize);
    expect(grid.benchCount).toBe(GAMEPLAY_CONFIG.benchCount);
    expect(grid.cells.length).toBe(GAMEPLAY_CONFIG.gridSize * GAMEPLAY_CONFIG.gridSize);
    expect(grid.cells[0]?.bench).toBe(0);

    const ops = selectOperations(state);
    expect(ops.copperPriceUsdPerTonne).toBe(getCopperPriceUsdPerTonne(state.seed, state.tick));
    expect(ops.saleQuote.proceedsUsd).toBe(0);
  });
});
