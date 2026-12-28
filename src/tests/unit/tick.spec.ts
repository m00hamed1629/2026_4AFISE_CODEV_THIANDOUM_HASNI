import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { createInitialState } from '../../engine/state/game-state';
import { applyTick, createTickContext } from '../../engine/sim/tick';

describe('createInitialState', () => {
  it('creates a deterministic minimal state', () => {
    const state = createInitialState({ seed: 42 });
    expect(state).toEqual({
      schemaVersion: GAME_CONFIG.schemaVersion,
      seed: 42,
      tick: 0,
      cashUsd: GAME_CONFIG.initialCashUsd,
      companyName: GAME_CONFIG.defaultCompanyName,
      endReason: null,
      extractedByColumn: Array(GAMEPLAY_CONFIG.gridSize ** 2).fill(0),
      blocksExtractedToday: 0,
      cutoffGradePct: GAMEPLAY_CONFIG.defaultCutoffGradePct,
      wasteTonnes: 0,
      tailingsTonnes: 0,
      oreStockTonnes: 0,
      oreStockCuTonnes: 0,
      concentrateTonnes: 0,
      concentrateCuTonnes: 0,
      copperMinedTonnes: 0,
      copperSoldTonnes: 0,
      plantDownDays: 0,
      breakdownCount: 0,
      incidentCount: 0,
      safetyBudgetLevel: 0,
      preventiveMaintenanceEnabled: false,
    });
  });

  it('uses default seed when omitted', () => {
    expect(createInitialState().seed).toBe(GAME_CONFIG.defaultSeed);
  });
});

describe('applyTick', () => {
  it('advances the tick by one without mutating the input', () => {
    const state = createInitialState({ seed: 1 });
    const frozen = structuredClone(state);
    const next = applyTick(state, createTickContext(state));

    expect(next.tick).toBe(1);
    expect(state).toEqual(frozen);
    expect(next).not.toBe(state);
  });

  it('resets the daily extraction allowance on each tick', () => {
    const state = { ...createInitialState({ seed: 1 }), blocksExtractedToday: 3 };
    const next = applyTick(state, createTickContext(state));
    expect(next.blocksExtractedToday).toBe(0);
  });

  it('ends the campaign when the configured day count is reached', () => {
    let state = createInitialState({ seed: 1 });
    for (let i = 0; i < GAME_CONFIG.campaignDays; i += 1) {
      state = applyTick(state, createTickContext(state));
    }
    expect(state.tick).toBe(GAME_CONFIG.campaignDays);
    expect(state.endReason).toBe('campaign_complete');
    expect(applyTick(state, createTickContext(state))).toBe(state);
  });
});
