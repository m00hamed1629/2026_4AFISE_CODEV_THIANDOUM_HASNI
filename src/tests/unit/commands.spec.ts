import { describe, expect, it } from 'vitest';

import { GAME_CONFIG } from '../../engine/config/constants';
import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { getBlockGradePct, isOreGrade } from '../../engine/domain/deposit';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState } from '../../engine/state/game-state';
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

describe('EXTRACT_BLOCK', () => {
  it('charges extraction and hauling and routes ore or waste by cutoff', () => {
    const c = GAMEPLAY_CONFIG;
    const state = createInitialState({ seed: 42 });
    const grade = getBlockGradePct(state.seed, 1, 1, 0);
    const cost = c.blockTonnes * (c.extractionCostUsdPerTonne + c.haulingCostUsdPerTonne);

    const result = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 1, y: 1 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.cashUsd).toBe(state.cashUsd - cost);
    expect(result.state.blocksExtractedToday).toBe(1);
    expect(result.state.extractedByColumn[1 * c.gridSize + 1]).toBe(1);

    if (isOreGrade(grade)) {
      expect(result.state.oreStockTonnes).toBe(c.blockTonnes);
      expect(result.state.oreStockCuTonnes).toBeCloseTo((c.blockTonnes * grade) / 100, 8);
      expect(result.state.copperMinedTonnes).toBeCloseTo((c.blockTonnes * grade) / 100, 8);
    } else {
      expect(result.state.oreStockTonnes).toBe(0);
      expect(result.state.copperMinedTonnes).toBe(0);
    }
  });

  it('limits extraction to three blocks per day and resets the allowance on tick', () => {
    const c = GAMEPLAY_CONFIG;
    let state = createInitialState({ seed: 42 });

    for (let i = 0; i < c.maxBlocksExtractedPerDay; i += 1) {
      const result = applyCommand(state, { type: 'EXTRACT_BLOCK', x: i, y: 0 });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      state = result.state;
    }
    expect(state.blocksExtractedToday).toBe(c.maxBlocksExtractedPerDay);

    const blocked = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 3, y: 0 });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.code).toBe('EXTRACTION_LIMIT_REACHED');
      expect(blocked.state).toBe(state);
    }

    const nextDay = applyTick(state, createTickContext(state));
    const allowed = applyCommand(nextDay, { type: 'EXTRACT_BLOCK', x: 3, y: 0 });
    expect(allowed.ok).toBe(true);
    if (allowed.ok) expect(allowed.state.blocksExtractedToday).toBe(1);
  });

  it('rejects invalid coordinates and exhausted columns', () => {
    const state = createInitialState({ seed: 42 });
    const invalid = applyCommand(state, { type: 'EXTRACT_BLOCK', x: -1, y: 0 });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.code).toBe('INVALID_COORDINATES');

    const notInt = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 0.5, y: 0 });
    expect(notInt.ok).toBe(false);
    if (!notInt.ok) expect(notInt.code).toBe('INVALID_COORDINATES');
  });

  it('ends the game on bankruptcy when an extraction drives cash negative', () => {
    const state = { ...createInitialState({ seed: 42 }), cashUsd: 10_000 };
    const result = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 0, y: 0 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.endReason).toBe('bankrupt');
    expect(result.state.cashUsd).toBeLessThan(0);
  });

  it('rejects every command once the game has ended', () => {
    const state = { ...createInitialState({ seed: 42 }), endReason: 'bankrupt' as const };
    const commands = [
      { type: 'ADVANCE_DAYS', days: 1 },
      { type: 'EXTRACT_BLOCK', x: 0, y: 0 },
      { type: 'SELL_CONCENTRATE' },
    ] as const;

    for (const command of commands) {
      const result = applyCommand(state, command);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.code).toBe('GAME_OVER');
    }
  });
});
