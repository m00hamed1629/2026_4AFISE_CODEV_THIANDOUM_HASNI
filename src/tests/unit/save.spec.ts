import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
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
    const commandResult = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 0, y: 0 });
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
      engineVersion: save.engineVersion,
      geologyVersion: save.geologyVersion,
    });
    expect(a).toBe(b);
    expect(saveToJson(save)).toBe(a);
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

  it('rejects non-finite or invalid numeric fields', () => {
    const save = createSave(createInitialState({ seed: 5 }));
    expect(() => parseSave({ ...save, tick: 1.5 })).toThrow(/malformed/i);
    expect(() => parseSave({ ...save, state: { ...save.state, cashUsd: Number.NaN } })).toThrow(
      /malformed/i,
    );
    expect(() =>
      parseSave({ ...save, state: { ...save.state, cashUsd: Number.POSITIVE_INFINITY } }),
    ).toThrow(/malformed/i);
    expect(() => parseSave({ ...save, state: { ...save.state, tick: -1 } })).toThrow(/malformed/i);
  });

  it('rejects inconsistent or missing state schema version', () => {
    const save = createSave(createInitialState({ seed: 5 }));
    expect(() => parseSave({ ...save, state: { ...save.state, schemaVersion: 999 } })).toThrow(
      /state\.schemaVersion/i,
    );
    expect(() =>
      parseSave({ ...save, state: { ...save.state, schemaVersion: undefined } }),
    ).toThrow(/malformed/i);
  });

  it('migrates a legacy v1 save with a non-canonical key order into v2', () => {
    const legacyJson =
      '{"state":{"tick":3,"seed":42,"schemaVersion":1,"cashUsd":50000000,"companyName":"Legacy Mine"},"tick":3,"seed":42,"schemaVersion":1}';
    const loaded = deserializeSave(legacyJson);

    expect(loaded.tick).toBe(3);
    expect(loaded.seed).toBe(42);
    expect(loaded.schemaVersion).toBe(GAME_CONFIG.schemaVersion);
    expect(loaded.state).toEqual(
      createInitialState({
        seed: 42,
        tick: 3,
        cashUsd: 50_000_000,
        companyName: 'Legacy Mine',
      }),
    );
    expect(saveToJson(loaded)).toBe(serializeSave(loaded));
  });

  it('rejects a malformed v1 save before migration', () => {
    const badV1 = {
      schemaVersion: 1,
      seed: 42,
      tick: 3,
      state: { schemaVersion: 1, seed: 42, tick: 3, cashUsd: Number.NaN, companyName: 'X' },
    };
    expect(() => parseSave(badV1)).toThrow(/malformed/i);
  });

  it('ignores unknown envelope and state properties', () => {
    const base = createInitialState({ seed: 5 });
    const save = createSave(base);
    const dirty = {
      ...save,
      extraEnvelope: 'drop me',
      state: { ...base, extraState: 'drop me too' },
    };

    const loaded = parseSave(dirty);

    expect(loaded).toEqual(createSave(base));
    expect(loaded).not.toHaveProperty('extraEnvelope');
    expect(loaded.state).not.toHaveProperty('extraState');
  });

  it('rejects invalid field types and empty company names', () => {
    const save = createSave(createInitialState({ seed: 5 }));

    expect(() => parseSave({ ...save, schemaVersion: '1' })).toThrow(/schemaVersion/i);
    expect(() => parseSave({ ...save, state: { ...save.state, companyName: '' } })).toThrow(
      /malformed/i,
    );
    expect(() => parseSave({ ...save, state: { ...save.state, companyName: '   ' } })).toThrow(
      /malformed/i,
    );
    expect(() => parseSave({ ...save, state: { ...save.state, companyName: 42 } })).toThrow(
      /malformed/i,
    );
    expect(() => parseSave({ ...save, state: null })).toThrow(/malformed/i);
  });

  it('rejects negative seeds in the envelope or the state', () => {
    const save = createSave(createInitialState({ seed: 5 }));

    expect(() => parseSave({ ...save, state: { ...save.state, seed: -1 } })).toThrow(/malformed/i);
    expect(() => parseSave({ ...save, seed: -1 })).toThrow(/malformed/i);
  });

  it('rejects inconsistent extracted column arrays and extraction counters', () => {
    const save = createSave(createInitialState({ seed: 5 }));
    const cellCount = GAMEPLAY_CONFIG.gridSize * GAMEPLAY_CONFIG.gridSize;

    expect(() => parseSave({ ...save, state: { ...save.state, extractedByColumn: [0] } })).toThrow(
      /extractedByColumn/i,
    );
    expect(() =>
      parseSave({
        ...save,
        state: { ...save.state, extractedByColumn: Array(cellCount).fill(9) },
      }),
    ).toThrow(/extractedByColumn/i);
    expect(() => parseSave({ ...save, state: { ...save.state, blocksExtractedToday: 4 } })).toThrow(
      /blocksExtractedToday/i,
    );
  });

  it('includes current schema, engine and geology versions', () => {
    const save = createSave(createInitialState());
    expect(save.schemaVersion).toBe(GAME_CONFIG.schemaVersion);
    expect(save.engineVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(save.geologyVersion).toBe(GAMEPLAY_CONFIG.geologyVersion);
  });
});

it('migrates a legacy v2 save by adding the default cutoff', () => {
  const base = createInitialState({ seed: 9, tick: 4, cashUsd: 7_000_000, companyName: 'V2 Mine' });
  const v2State = { ...base };
  delete (v2State as Record<string, unknown>).cutoffGradePct;
  const loaded = parseSave({
    schemaVersion: 2,
    engineVersion: '0.3.0',
    geologyVersion: GAMEPLAY_CONFIG.geologyVersion,
    seed: 9,
    tick: 4,
    state: { ...v2State, schemaVersion: 2 },
  });
  expect(loaded.schemaVersion).toBe(GAME_CONFIG.schemaVersion);
  expect(loaded.state.cutoffGradePct).toBe(GAMEPLAY_CONFIG.defaultCutoffGradePct);
  expect(loaded.state.tick).toBe(4);
  expect(loaded.state.cashUsd).toBe(7_000_000);
});

it('rejects malformed cutoff values', () => {
  const save = createSave(createInitialState({ seed: 5 }));
  expect(() => parseSave({ ...save, state: { ...save.state, cutoffGradePct: 0.12 } })).toThrow(
    /cutoffGradePct/i,
  );
  expect(() => parseSave({ ...save, state: { ...save.state, cutoffGradePct: 0.05 } })).toThrow(
    /cutoffGradePct/i,
  );
  expect(() => parseSave({ ...save, state: { ...save.state, cutoffGradePct: '0.3' } })).toThrow(
    /cutoffGradePct/i,
  );
});

it('migrates a legacy v4 save by defaulting safety fields', () => {
  const base = {
    ...createInitialState({ seed: 11, tick: 6, cashUsd: 4_000_000, companyName: 'V4 Mine' }),
    schemaVersion: 4,
  } as const;
  const v4State = { ...base };
  delete (v4State as Record<string, unknown>).incidentCount;
  delete (v4State as Record<string, unknown>).safetyBudgetLevel;
  const loaded = parseSave({
    schemaVersion: 4,
    engineVersion: '0.4.0',
    geologyVersion: GAMEPLAY_CONFIG.geologyVersion,
    seed: 11,
    tick: 6,
    state: v4State,
  });
  expect(loaded.schemaVersion).toBe(GAME_CONFIG.schemaVersion);
  expect(loaded.state.incidentCount).toBe(0);
  expect(loaded.state.safetyBudgetLevel).toBe(0);
  expect(loaded.state.tick).toBe(6);
});

it('rejects malformed safety fields', () => {
  const save = createSave(createInitialState({ seed: 5 }));
  expect(() => parseSave({ ...save, state: { ...save.state, incidentCount: -1 } })).toThrow(
    /safety/i,
  );
  expect(() => parseSave({ ...save, state: { ...save.state, safetyBudgetLevel: 3 } })).toThrow(
    /safety/i,
  );
});

it('migrates a legacy v5 save by defaulting preventive maintenance off', () => {
  const base = {
    ...createInitialState({ seed: 13, tick: 7, cashUsd: 3_000_000, companyName: 'V5 Mine' }),
    schemaVersion: 5,
  } as const;
  const v5State = { ...base };
  delete (v5State as Record<string, unknown>).preventiveMaintenanceEnabled;
  const loaded = parseSave({
    schemaVersion: 5,
    engineVersion: '0.3.0',
    geologyVersion: GAMEPLAY_CONFIG.geologyVersion,
    seed: 13,
    tick: 7,
    state: v5State,
  });
  expect(loaded.schemaVersion).toBe(GAME_CONFIG.schemaVersion);
  expect(loaded.state.preventiveMaintenanceEnabled).toBe(false);
  expect(loaded.state.tick).toBe(7);
  expect(loaded.state.cashUsd).toBe(3_000_000);
});

it('rejects a malformed preventive maintenance field', () => {
  const save = createSave(createInitialState({ seed: 5 }));
  expect(() =>
    parseSave({
      ...save,
      state: { ...save.state, preventiveMaintenanceEnabled: 'yes' },
    }),
  ).toThrow(/preventiveMaintenanceEnabled/i);
});
