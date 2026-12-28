/**
 * Demo score for the 3h playable slice (NOT the official 5-pillar score).
 * Pure function of measured state only; no randomness, no direct purchases.
 */
import { GAME_CONFIG } from '../config/constants';
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import type { GameState } from '../state/game-state';
import { computeRehabilitationCostUsd } from './closure';

export interface ScoreBreakdown {
  readonly score: number;
  readonly econ: number;
  readonly operational: number;
  readonly profitUsd: number;
  readonly netResultUsd: number;
  readonly rehabilitationCostUsd: number;
  readonly bankrupt: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function computeScore(state: GameState): ScoreBreakdown {
  const bankrupt = state.endReason === 'bankrupt';
  const rehabilitationCostUsd = computeRehabilitationCostUsd(state.wasteTonnes);
  const profitUsd = state.cashUsd - GAME_CONFIG.initialCashUsd;
  const netResultUsd = state.cashUsd - rehabilitationCostUsd - GAME_CONFIG.initialCashUsd;
  const econ = bankrupt ? 0 : clamp01(netResultUsd / GAMEPLAY_CONFIG.profitTargetUsd);
  const operational =
    state.copperMinedTonnes > 0 ? clamp01(state.copperSoldTonnes / state.copperMinedTonnes) : 0;

  const score = Math.round(
    1000 * (GAMEPLAY_CONFIG.econWeight * econ + GAMEPLAY_CONFIG.operationalWeight * operational),
  );

  return { score, econ, operational, profitUsd, netResultUsd, rehabilitationCostUsd, bankrupt };
}
