/**
 * Deterministic simplified deposit for the 3h playable slice.
 *
 * This is NOT geostatistics: grade is a weighted mix of a 2x2 macro draw and
 * a per-cell detail draw from the existing seeded RNG. No SGS, no kriging.
 */
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { rng } from '../core/rng';

export type BlockClass = 'waste' | 'low' | 'medium' | 'high';

export interface SurfaceBlock {
  readonly x: number;
  readonly y: number;
  readonly bench: number;
  readonly gradePct: number;
  readonly blockClass: BlockClass;
  readonly isOre: boolean;
  readonly extractedCount: number;
}

function isGridCoordinate(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < GAMEPLAY_CONFIG.gridSize;
}

export function columnCount(): number {
  return GAMEPLAY_CONFIG.gridSize ** 2;
}

export function columnIndex(x: number, y: number): number {
  if (!isGridCoordinate(x) || !isGridCoordinate(y)) {
    throw new RangeError(`Invalid grid coordinate: (${String(x)}, ${String(y)})`);
  }
  return y * GAMEPLAY_CONFIG.gridSize + x;
}

function macroCellIndex(x: number, y: number): number {
  const width = Math.ceil(GAMEPLAY_CONFIG.gridSize / GAMEPLAY_CONFIG.macroCellSize);
  const mx = Math.floor(x / GAMEPLAY_CONFIG.macroCellSize);
  const my = Math.floor(y / GAMEPLAY_CONFIG.macroCellSize);
  return my * width + mx;
}

export function getBlockGradePct(seed: number, x: number, y: number, bench: number): number {
  const c = GAMEPLAY_CONFIG;
  const cell = columnIndex(x, y);
  if (!Number.isInteger(bench) || bench < 0 || bench >= c.benchCount) {
    throw new RangeError(`Invalid bench index: ${String(bench)}`);
  }
  const macro = rng(seed, 'geology-macro', macroCellIndex(x, y), bench);
  const detail = rng(seed, 'geology-detail', cell, bench);
  const raw = c.macroWeight * macro + c.detailWeight * detail;
  return c.gradeMinPct + (c.gradeMaxPct - c.gradeMinPct) * raw;
}

export function classifyGradePct(gradePct: number): BlockClass {
  const c = GAMEPLAY_CONFIG;
  if (gradePct < c.oreCutoffGradePct) return 'waste';
  if (gradePct < c.gradeLowUpperPct) return 'low';
  if (gradePct < c.gradeMediumUpperPct) return 'medium';
  return 'high';
}

/** True when the economic cutoff routes the block to the plant (>= cutoff). */
export function isOreGrade(gradePct: number, cutoffGradePct: number): boolean {
  return gradePct >= cutoffGradePct;
}

/** Returns the topmost remaining block in a column, or null if exhausted. */
export function getSurfaceBlock(
  seed: number,
  extractedByColumn: readonly number[],
  x: number,
  y: number,
  cutoffGradePct: number = GAMEPLAY_CONFIG.defaultCutoffGradePct,
): SurfaceBlock | null {
  const index = columnIndex(x, y);
  if (extractedByColumn.length !== columnCount()) {
    throw new RangeError('extractedByColumn has an invalid length');
  }
  const extractedCount = extractedByColumn[index] ?? 0;
  if (extractedCount >= GAMEPLAY_CONFIG.benchCount) return null;

  const gradePct = getBlockGradePct(seed, x, y, extractedCount);
  return {
    x,
    y,
    bench: extractedCount,
    gradePct,
    blockClass: classifyGradePct(gradePct),
    isOre: isOreGrade(gradePct, cutoffGradePct),
    extractedCount,
  };
}
