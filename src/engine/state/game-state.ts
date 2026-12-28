import { GAME_CONFIG } from '../config/constants';
import { GAMEPLAY_CONFIG } from '../config/gameplay';

export type EndReason = 'campaign_complete' | 'bankrupt';

export interface GameState {
  readonly schemaVersion: number;
  readonly seed: number;
  readonly tick: number;
  readonly cashUsd: number;
  readonly companyName: string;
  readonly endReason: EndReason | null;
  /** Number of extracted benches per column (0..benchCount), row-major. */
  readonly extractedByColumn: readonly number[];
  readonly blocksExtractedToday: number;
  /** Player-selected economic cutoff, % Cu. */
  readonly cutoffGradePct: number;
  readonly wasteTonnes: number;
  readonly tailingsTonnes: number;
  readonly oreStockTonnes: number;
  readonly oreStockCuTonnes: number;
  readonly concentrateTonnes: number;
  readonly concentrateCuTonnes: number;
  readonly copperMinedTonnes: number;
  readonly copperSoldTonnes: number;
  readonly plantDownDays: number;
  readonly breakdownCount: number;
  readonly incidentCount: number;
  readonly safetyBudgetLevel: 0 | 1 | 2;
  readonly preventiveMaintenanceEnabled: boolean;
}

export interface CreateInitialStateOptions {
  readonly seed?: number;
  readonly companyName?: string;
  readonly cashUsd?: number;
  readonly tick?: number;
}

export function createInitialState(options: CreateInitialStateOptions = {}): GameState {
  return {
    schemaVersion: GAME_CONFIG.schemaVersion,
    seed: options.seed ?? GAME_CONFIG.defaultSeed,
    tick: options.tick ?? 0,
    cashUsd: options.cashUsd ?? GAME_CONFIG.initialCashUsd,
    companyName: options.companyName ?? GAME_CONFIG.defaultCompanyName,
    endReason: null,
    extractedByColumn: Array<number>(GAMEPLAY_CONFIG.gridSize ** 2).fill(0),
    blocksExtractedToday: 0,
    cutoffGradePct: GAMEPLAY_CONFIG.defaultCutoffGradePct,
    wasteTonnes: 0,
    tailingsTonnes: 0,
    oreStockTonnes: 0,
    oreStockCuTonnes: 0,
    concentrateTonnes: 0,
    concentrateCuTonnes: 0,
    copperMinedTonnes: 0,
    copperSoldTonnes: 0,
    plantDownDays: 0,
    breakdownCount: 0,
    incidentCount: 0,
    safetyBudgetLevel: 0,
    preventiveMaintenanceEnabled: false,
  };
}

/** Pure end-condition check applied after any cash outflow. */
export function endIfBankrupt(state: GameState): GameState {
  if (state.endReason === null && state.cashUsd < 0) {
    return { ...state, endReason: 'bankrupt' };
  }
  return state;
}
