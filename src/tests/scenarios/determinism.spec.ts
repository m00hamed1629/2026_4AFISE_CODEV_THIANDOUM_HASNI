import { describe, expect, it } from 'vitest';

import { hashState } from '../../engine/core/hash';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState } from '../../engine/state/game-state';
import { applyTick, createTickContext } from '../../engine/sim/tick';
import { deserializeSave, saveToJson } from '../../engine/state/save';

function createSave(state: ReturnType<typeof createInitialState>) {
  return { schemaVersion: state.schemaVersion, seed: state.seed, tick: state.tick, state };
}

describe('determinism', () => {
  it('produces the same state hash for 1000 ticks on two runs', () => {
    const run = () => {
      let state = createInitialState({ seed: 2027 });
      for (let i = 0; i < 1000; i += 1) {
        state = applyTick(state, createTickContext(state));
      }
      return hashState(state);
    };

    expect(run()).toBe(run());
  });

  it('produces the same state hash with identical commands', () => {
    const run = () => {
      let state = createInitialState({ seed: 77 });
      for (let i = 0; i < 30; i += 1) {
        const result = applyCommand(state, { type: 'ADVANCE_DAYS', days: 3 });
        if (!result.ok) throw new Error(result.error);
        state = result.state;
        state = applyTick(state, createTickContext(state));
      }
      return hashState(state);
    };

    expect(run()).toBe(run());
  });

  it('survives save/load with the same state hash', () => {
    let state = createInitialState({ seed: 42 });
    for (let i = 0; i < 100; i += 1) {
      state = applyTick(state, createTickContext(state));
    }

    const reloaded = deserializeSave(saveToJson(createSave(state))).state;
    expect(hashState(reloaded)).toBe(hashState(state));
  });
});
