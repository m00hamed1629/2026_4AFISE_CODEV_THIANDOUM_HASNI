import { describe, expect, it } from 'vitest';

import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import {
  classifyGradePct,
  columnCount,
  columnIndex,
  getBlockGradePct,
  getSurfaceBlock,
  isOreGrade,
} from '../../engine/domain/deposit';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState } from '../../engine/state/game-state';

describe('deposit', () => {
  it('generates the same grade for the same seed, cell and bench', () => {
    const a = getBlockGradePct(42, 3, 5, 1);
    const b = getBlockGradePct(42, 3, 5, 1);
    expect(a).toBe(b);
    expect(getBlockGradePct(43, 3, 5, 1)).not.toBe(a);
  });

  it('keeps every block grade inside the calibration range', () => {
    for (let bench = 0; bench < GAMEPLAY_CONFIG.benchCount; bench += 1) {
      for (let y = 0; y < GAMEPLAY_CONFIG.gridSize; y += 1) {
        for (let x = 0; x < GAMEPLAY_CONFIG.gridSize; x += 1) {
          const grade = getBlockGradePct(2027, x, y, bench);
          expect(grade).toBeGreaterThanOrEqual(GAMEPLAY_CONFIG.gradeMinPct);
          expect(grade).toBeLessThanOrEqual(GAMEPLAY_CONFIG.gradeMaxPct);
        }
      }
    }
  });

  it('classifies grades at the calibration thresholds', () => {
    const c = GAMEPLAY_CONFIG;
    expect(classifyGradePct(c.gradeMinPct)).toBe('waste');
    expect(isOreGrade(c.oreCutoffGradePct - 0.01, c.oreCutoffGradePct)).toBe(false);
    expect(classifyGradePct(c.oreCutoffGradePct)).toBe('low');
    expect(isOreGrade(c.oreCutoffGradePct, c.oreCutoffGradePct)).toBe(true);
    expect(classifyGradePct(c.gradeLowUpperPct)).toBe('medium');
    expect(classifyGradePct(c.gradeMediumUpperPct)).toBe('high');
  });

  it('routes the same grade differently depending on the economic cutoff', () => {
    const gradePct = 0.25;
    expect(isOreGrade(gradePct, 0.2)).toBe(true);
    expect(isOreGrade(gradePct, 0.3)).toBe(false);
  });

  it('rejects out-of-bounds coordinates and benches', () => {
    expect(() => columnIndex(-1, 0)).toThrow(/coordinate/i);
    expect(() => columnIndex(0, GAMEPLAY_CONFIG.gridSize)).toThrow(/coordinate/i);
    expect(() => getBlockGradePct(42, 0, 0, GAMEPLAY_CONFIG.benchCount)).toThrow(/bench/i);
    expect(columnCount()).toBe(GAMEPLAY_CONFIG.gridSize * GAMEPLAY_CONFIG.gridSize);
  });

  it('reveals the next bench only after the surface block is extracted', () => {
    const state = createInitialState({ seed: 42 });
    const initial = getSurfaceBlock(state.seed, state.extractedByColumn, 2, 2);
    expect(initial?.bench).toBe(0);
    expect(initial?.gradePct).toBe(getBlockGradePct(42, 2, 2, 0));

    const result = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 2, y: 2 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const next = getSurfaceBlock(result.state.seed, result.state.extractedByColumn, 2, 2);
    expect(next?.bench).toBe(1);
    expect(next?.gradePct).toBe(getBlockGradePct(42, 2, 2, 1));
  });

  it('returns null once every bench of a column is extracted', () => {
    let state = createInitialState({ seed: 8 });
    for (let i = 0; i < GAMEPLAY_CONFIG.benchCount; i += 1) {
      const result = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 0, y: 0 });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      state = result.state;
    }

    expect(getSurfaceBlock(state.seed, state.extractedByColumn, 0, 0)).toBeNull();
    const extra = applyCommand(state, { type: 'EXTRACT_BLOCK', x: 0, y: 0 });
    expect(extra.ok).toBe(false);
    if (!extra.ok) expect(extra.code).toBe('COLUMN_EXHAUSTED');
  });
});
