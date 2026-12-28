import { GAME_CONFIG } from '../config/constants';
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { formatGameDate } from '../core/date';
import { getSurfaceBlock, type BlockClass } from '../domain/deposit';
import { getBreakdownProbabilityPerDay, getMaintenanceDailyCostUsd } from '../domain/maintenance';
import { getCopperPriceUsdPerTonne, quoteConcentrateSale, type SaleQuote } from '../domain/market';
import { computeIncidentProbability, getSafetyBudgetOption } from '../domain/safety';
import type { GameState } from './game-state';

export interface HudViewModel {
  readonly tick: number;
  readonly date: string;
  readonly cashUsd: number;
  readonly companyName: string;
  readonly seed: number;
  readonly progress: number;
  readonly extractionUsedToday: number;
  readonly extractionLimitPerDay: number;
  readonly cutoffGradePct: number;
  readonly isEnded: boolean;
}

export interface MineCellViewModel {
  readonly x: number;
  readonly y: number;
  readonly bench: number;
  readonly gradePct: number | null;
  readonly blockClass: BlockClass | 'exhausted';
  readonly isOre: boolean;
}

export interface MineGridViewModel {
  readonly size: number;
  readonly benchCount: number;
  readonly cells: readonly MineCellViewModel[];
  readonly extractedBlocks: number;
}

export interface OperationsViewModel {
  readonly oreStockTonnes: number;
  readonly oreStockCuTonnes: number;
  readonly oreGradePct: number;
  readonly concentrateTonnes: number;
  readonly concentrateCuTonnes: number;
  readonly copperPriceUsdPerTonne: number;
  readonly saleQuote: SaleQuote;
  readonly plantDownDays: number;
  readonly breakdownCount: number;
  readonly preventiveMaintenanceEnabled: boolean;
  readonly maintenanceDailyCostUsd: number;
  readonly breakdownRiskPct: number;
  readonly copperMinedTonnes: number;
  readonly copperSoldTonnes: number;
  readonly wasteTonnes: number;
  readonly tailingsTonnes: number;
  readonly incidentCount: number;
  readonly safetyBudgetLevel: 0 | 1 | 2;
  readonly safetyDailyCostUsd: number;
  readonly incidentRiskPct: number;
}

const hudCache = new WeakMap<GameState, HudViewModel>();
const gridCache = new WeakMap<GameState, MineGridViewModel>();
const operationsCache = new WeakMap<GameState, OperationsViewModel>();

export function selectTick(state: GameState): number {
  return state.tick;
}

export function selectDate(state: GameState): string {
  return formatGameDate(state.tick);
}

export function selectCash(state: GameState): number {
  return state.cashUsd;
}

export function selectProgress(state: GameState): number {
  return Math.min(1, state.tick / GAME_CONFIG.campaignDays);
}

export function selectHud(state: GameState): HudViewModel {
  const cached = hudCache.get(state);
  if (cached) return cached;

  const hud: HudViewModel = {
    tick: state.tick,
    date: selectDate(state),
    cashUsd: state.cashUsd,
    companyName: state.companyName,
    seed: state.seed,
    progress: selectProgress(state),
    extractionUsedToday: state.blocksExtractedToday,
    extractionLimitPerDay: GAMEPLAY_CONFIG.maxBlocksExtractedPerDay,
    cutoffGradePct: state.cutoffGradePct,
    isEnded: state.endReason !== null,
  };
  hudCache.set(state, hud);
  return hud;
}

export function selectMineGrid(state: GameState): MineGridViewModel {
  const cached = gridCache.get(state);
  if (cached) return cached;

  const size = GAMEPLAY_CONFIG.gridSize;
  const cells: MineCellViewModel[] = [];
  let extractedBlocks = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const surface = getSurfaceBlock(
        state.seed,
        state.extractedByColumn,
        x,
        y,
        state.cutoffGradePct,
      );
      if (surface === null) {
        cells.push({
          x,
          y,
          bench: GAMEPLAY_CONFIG.benchCount,
          gradePct: null,
          blockClass: 'exhausted',
          isOre: false,
        });
      } else {
        cells.push({
          x: surface.x,
          y: surface.y,
          bench: surface.bench,
          gradePct: surface.gradePct,
          blockClass: surface.blockClass,
          isOre: surface.isOre,
        });
      }
    }
    extractedBlocks += state.extractedByColumn
      .slice(y * size, (y + 1) * size)
      .reduce((a, b) => a + b, 0);
  }

  const grid: MineGridViewModel = {
    size,
    benchCount: GAMEPLAY_CONFIG.benchCount,
    cells,
    extractedBlocks,
  };
  gridCache.set(state, grid);
  return grid;
}

export function selectOperations(state: GameState): OperationsViewModel {
  const cached = operationsCache.get(state);
  if (cached) return cached;

  const copperPriceUsdPerTonne = getCopperPriceUsdPerTonne(state.seed, state.tick);
  const ops: OperationsViewModel = {
    oreStockTonnes: state.oreStockTonnes,
    oreStockCuTonnes: state.oreStockCuTonnes,
    oreGradePct:
      state.oreStockTonnes > 0 ? (state.oreStockCuTonnes / state.oreStockTonnes) * 100 : 0,
    concentrateTonnes: state.concentrateTonnes,
    concentrateCuTonnes: state.concentrateCuTonnes,
    copperPriceUsdPerTonne,
    saleQuote: quoteConcentrateSale(state, copperPriceUsdPerTonne),
    plantDownDays: state.plantDownDays,
    breakdownCount: state.breakdownCount,
    preventiveMaintenanceEnabled: state.preventiveMaintenanceEnabled,
    maintenanceDailyCostUsd: getMaintenanceDailyCostUsd(state.preventiveMaintenanceEnabled),
    breakdownRiskPct: getBreakdownProbabilityPerDay(state.preventiveMaintenanceEnabled) * 100,
    copperMinedTonnes: state.copperMinedTonnes,
    copperSoldTonnes: state.copperSoldTonnes,
    wasteTonnes: state.wasteTonnes,
    tailingsTonnes: state.tailingsTonnes,
    incidentCount: state.incidentCount,
    safetyBudgetLevel: state.safetyBudgetLevel,
    safetyDailyCostUsd: getSafetyBudgetOption(state.safetyBudgetLevel).dailyCostUsd,
    incidentRiskPct:
      computeIncidentProbability(state.blocksExtractedToday, state.safetyBudgetLevel) * 100,
  };
  operationsCache.set(state, ops);
  return ops;
}
