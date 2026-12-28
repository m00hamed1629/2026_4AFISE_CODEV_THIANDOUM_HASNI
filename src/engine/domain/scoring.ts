/**
 * Demo score for the 3h playable slice (NOT the official 5-pillar score).
 * Pure function of measured state only; no randomness, no direct purchases.
 * All thresholds are provisional game calibrations (see gameplay.ts).
 */
import { GAME_CONFIG } from '../config/constants';
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import type { GameState } from '../state/game-state';
import { computeRehabilitationCostUsd } from './closure';

export interface ScoreBreakdown {
  readonly score: number;
  readonly economy: number;
  readonly exploitation: number;
  readonly safety: number;
  readonly environment: number;
  readonly activity: number;
  readonly envIntensityTonnesPerTonneCu: number;
  readonly incidentRatePer100Blocks: number;
  readonly profitUsd: number;
  readonly netResultUsd: number;
  readonly rehabilitationCostUsd: number;
  readonly bankrupt: boolean;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function ramp(value: number, full: number, zero: number): number {
  if (value <= full) return 0;
  if (value >= zero) return 1;
  return (value - full) / (zero - full);
}

export function computeScore(state: GameState): ScoreBreakdown {
  const c = GAMEPLAY_CONFIG;
  const bankrupt = state.endReason === 'bankrupt';
  const rehabilitationCostUsd = computeRehabilitationCostUsd(state.wasteTonnes);
  const profitUsd = state.cashUsd - GAME_CONFIG.initialCashUsd;
  const netResultUsd = state.cashUsd - rehabilitationCostUsd - GAME_CONFIG.initialCashUsd;

  const blocksExtracted = state.extractedByColumn.reduce((a, b) => a + b, 0);
  const activity = clamp01(blocksExtracted / c.activityReferenceBlocks);
  const economy = bankrupt ? 0 : clamp01(netResultUsd / c.profitTargetUsd);
  const exploitation =
    state.copperMinedTonnes > 0
      ? activity * clamp01(state.copperSoldTonnes / state.copperMinedTonnes)
      : 0;

  const incidentRatePer100Blocks =
    blocksExtracted > 0 ? (state.incidentCount * 100) / blocksExtracted : 0;
  const safety =
    activity *
    (1 -
      ramp(
        incidentRatePer100Blocks,
        c.safetyIncidentRateFullPer100Blocks,
        c.safetyIncidentRateZeroPer100Blocks,
      ));

  const envIntensityTonnesPerTonneCu =
    (state.wasteTonnes + state.tailingsTonnes) / state.copperSoldTonnes;
  const environment =
    state.copperSoldTonnes > 0
      ? activity *
        (1 -
          ramp(
            envIntensityTonnesPerTonneCu,
            c.envIntensityFullTonnesPerTonneCu,
            c.envIntensityZeroTonnesPerTonneCu,
          ))
      : 0;

  const score = Math.round(
    1000 *
      (c.econWeight * economy +
        c.exploitationWeight * exploitation +
        c.safetyWeight * safety +
        c.environmentWeight * environment),
  );

  return {
    score,
    economy,
    exploitation,
    safety,
    environment,
    activity,
    envIntensityTonnesPerTonneCu,
    incidentRatePer100Blocks,
    profitUsd,
    netResultUsd,
    rehabilitationCostUsd,
    bankrupt,
  };
}
