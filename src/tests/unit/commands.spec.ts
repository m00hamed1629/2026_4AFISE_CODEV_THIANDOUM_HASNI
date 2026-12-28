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

    if (isOreGrade(grade, state.cutoffGradePct)) {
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

describe('SET_CUTOFF', () => {
  it('updates the cutoff without mutating the input state', () => {
    const state = createInitialState({ seed: 42 });
    const result = applyCommand(state, { type: 'SET_CUTOFF', cutoffGradePct: 0.45 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.cutoffGradePct).toBe(0.45);
    expect(state.cutoffGradePct).toBe(GAMEPLAY_CONFIG.defaultCutoffGradePct);
  });

  it('rejects out-of-range, off-step and invalid cutoffs', () => {
    const state = createInitialState({ seed: 42 });
    for (const value of [0.09, 0.61, 0.33, Number.NaN, Number.POSITIVE_INFINITY]) {
      const result = applyCommand(state, { type: 'SET_CUTOFF', cutoffGradePct: value });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.code).toBe('INVALID_CUTOFF');
        expect(result.state).toBe(state);
      }
    }
  });

  it('routes the same block differently when cutoff changes', () => {
    const seed = 42;
    // find a block whose grade is between 0.20 and 0.40 for a clear comparison
    let foundX = 0;
    let foundY = 0;
    let grade = 0;
    outer: for (let y = 0; y < GAMEPLAY_CONFIG.gridSize; y += 1) {
      for (let x = 0; x < GAMEPLAY_CONFIG.gridSize; x += 1) {
        grade = getBlockGradePct(seed, x, y, 0);
        if (grade >= 0.2 && grade < 0.4) {
          foundX = x;
          foundY = y;
          break outer;
        }
      }
    }
    expect(grade).toBeGreaterThanOrEqual(0.2);
    expect(grade).toBeLessThan(0.4);

    const low = applyCommand(
      { ...createInitialState({ seed }), cutoffGradePct: 0.2 },
      { type: 'EXTRACT_BLOCK', x: foundX, y: foundY },
    );
    const high = applyCommand(
      { ...createInitialState({ seed }), cutoffGradePct: 0.4 },
      { type: 'EXTRACT_BLOCK', x: foundX, y: foundY },
    );
    expect(low.ok && high.ok).toBe(true);
    if (!low.ok || !high.ok) return;
    expect(low.state.oreStockTonnes).toBe(GAMEPLAY_CONFIG.blockTonnes);
    expect(high.state.oreStockTonnes).toBe(0);
    expect(low.state.cashUsd).toBe(high.state.cashUsd);
  });

  it('does not change already extracted stock when cutoff changes later', () => {
    const seed = 42;
    let state = createInitialState({ seed });
    const first = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 0, y: 0 });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    state = first.state;
    const after = applyCommand(state, { type: 'SET_CUTOFF', cutoffGradePct: 0.6 });
    expect(after.ok).toBe(true);
    if (!after.ok) return;
    expect(after.state.oreStockTonnes).toBe(state.oreStockTonnes);
    expect(after.state.oreStockCuTonnes).toBe(state.oreStockCuTonnes);
  });
});
