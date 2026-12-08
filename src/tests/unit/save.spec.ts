import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { hashState } from '../../engine/core/hash';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState } from '../../engine/state/game-state';
import { applyTick, createTickContext } from '../../engine/sim/tick';
import {
  createSave,
  deserializeSave,
  parseSave,
  saveToJson,
  serializeSave,
} from '../../engine/state/save';

describe('save', () => {
  it('round-trips a save envelope', () => {
    let state = createInitialState({ seed: 123 });
    state = applyTick(state, createTickContext(state));
    const commandResult = applyCommand(state, { type: 'ADVANCE_DAYS', days: 3 });
    expect(commandResult.ok).toBe(true);
    if (!commandResult.ok) return;

    const save = createSave(commandResult.state);
    const json = saveToJson(save);
    const loaded = deserializeSave(json);

    expect(loaded).toEqual(save);
    expect(loaded.state).toEqual(commandResult.state);
    expect(hashState(loaded.state)).toBe(hashState(commandResult.state));
  });

  it('serializes canonically (stable key order)', () => {
    const state = createInitialState({ seed: 1 });
    const save = createSave(state);
    const a = serializeSave(save);
    const b = serializeSave({
      state: save.state,
      tick: save.tick,
      seed: save.seed,
      schemaVersion: save.schemaVersion,
    });
    expect(a).toBe(b);
  });

  it('rejects unknown schema versions', () => {
    const save = createSave(createInitialState());
    const bad = { ...save, schemaVersion: 999 };
    expect(() => parseSave(bad)).toThrow(/schema version/i);
  });

  it('rejects malformed payloads', () => {
    expect(() => deserializeSave('{"nope":true}')).toThrow(/invalid save/i);
    expect(() => deserializeSave('not json')).toThrow();
  });

  it('rejects inconsistent seed/tick metadata', () => {
    const save = createSave(createInitialState({ seed: 5 }));
    expect(() => parseSave({ ...save, seed: 6 })).toThrow(/seed/i);
    expect(() => parseSave({ ...save, tick: 99 })).toThrow(/tick/i);
  });

  it('includes current schema version', () => {
    const save = createSave(createInitialState());
    expect(save.schemaVersion).toBe(GAME_CONFIG.schemaVersion);
  });
});
