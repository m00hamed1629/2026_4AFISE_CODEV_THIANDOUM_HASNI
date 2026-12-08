import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { createInitialState } from '../../engine/state/game-state';
import { applyCommand } from '../../engine/state/commands';
import { applyTick, createTickContext } from '../../engine/sim/tick';

describe('applyCommand', () => {
  it('advances days with a valid ADVANCE_DAYS command', () => {
    const state = createInitialState({ seed: 1 });
    const result = applyCommand(state, { type: 'ADVANCE_DAYS', days: 7 });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    let expected = state;
    for (let i = 0; i < 7; i += 1) {
      expected = applyTick(expected, createTickContext(expected));
    }
    expect(result.state).toEqual(expected);
    expect(result.state.tick).toBe(7);
  });

  it('accepts the maximum allowed advance', () => {
    const state = createInitialState();
    const result = applyCommand(state, { type: 'ADVANCE_DAYS', days: GAME_CONFIG.maxAdvanceDays });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.tick).toBe(GAME_CONFIG.maxAdvanceDays);
    }
  });

  it('rejects non-integer or out-of-range days without mutating state', () => {
    const state = createInitialState({ seed: 3 });
    const frozen = structuredClone(state);
    const invalids = [0, -1, 31, 1.5, Number.NaN, Number.POSITIVE_INFINITY];

    for (const days of invalids) {
      const result = applyCommand(state, { type: 'ADVANCE_DAYS', days });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toMatch(/days/i);
        expect(result.state).toBe(state);
      }
    }

    expect(state).toEqual(frozen);
  });

  it('rejects unknown command types', () => {
    const state = createInitialState();
    const result = applyCommand(state, { type: 'DO_NOTHING' } as never);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/unknown/i);
      expect(result.state).toBe(state);
    }
  });
});
