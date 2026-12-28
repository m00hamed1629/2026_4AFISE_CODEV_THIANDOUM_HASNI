/**
 * Closure/rehabilitation calculations (pure). Provisional game calibration.
 */
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import type { GameState } from '../state/game-state';

export interface ClosureView {
  readonly wasteTonnes: number;
  readonly tailingsTonnes: number;
  readonly rehabilitationCostUsd: number;
  /** Treasury minus rehabilitation provision; no retroactive bankruptcy. */
  readonly netResultUsd: number;
}

export function computeRehabilitationCostUsd(wasteTonnes: number): number {
  return wasteTonnes * GAMEPLAY_CONFIG.rehabilitationCostUsdPerTonneWaste;
}

export function selectClosure(state: GameState): ClosureView {
  const rehabilitationCostUsd = computeRehabilitationCostUsd(state.wasteTonnes);
  return {
    wasteTonnes: state.wasteTonnes,
    tailingsTonnes: state.tailingsTonnes,
    rehabilitationCostUsd,
    netResultUsd: state.cashUsd - rehabilitationCostUsd,
  };
}
