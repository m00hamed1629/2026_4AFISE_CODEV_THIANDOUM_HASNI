import { describe, expect, it } from 'vitest';

import { createInitialState } from '../../engine/state/game-state';
import { applyTick, createTickContext } from '../../engine/sim/tick';
import { GAME_CONFIG } from '../../engine/config/constants';

describe('createInitialState', () => {
  it('creates a deterministic minimal state', () => {
    const state = createInitialState({ seed: 42 });
    expect(state).toEqual({
      schemaVersion: GAME_CONFIG.schemaVersion,
      seed: 42,
      tick: 0,
      cashUsd: GAME_CONFIG.initialCashUsd,
      companyName: GAME_CONFIG.defaultCompanyName,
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

  it('is deterministic for the same state', () => {
    const state = createInitialState({ seed: 99 });
    const a = applyTick(state, createTickContext(state));
    const b = applyTick(state, createTickContext(state));
    expect(a).toEqual(b);
  });

  it('advances repeatedly to the expected tick', () => {
    let state = createInitialState({ seed: 5 });
    for (let i = 0; i < 10; i += 1) {
      state = applyTick(state, createTickContext(state));
    }
    expect(state.tick).toBe(10);
  });
});
