import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { endIfBankrupt, type GameState } from '../state/game-state';
import type { System } from '../sim/context';

/** Aggregated ore processing and fixed daily site costs. */
export const operationsSystem: System = (state: GameState): GameState => {
  if (state.endReason !== null) return state;
  const c = GAMEPLAY_CONFIG;
  let next = state;

  if (state.plantDownDays === 0 && state.oreStockTonnes > 0 && state.oreStockCuTonnes > 0) {
    const feedTonnes = Math.min(state.oreStockTonnes, c.plantCapacityTonnesPerDay);
    const feedRatio = feedTonnes / state.oreStockTonnes;
    const feedCuTonnes = state.oreStockCuTonnes * feedRatio;
    const recoveredCuTonnes = feedCuTonnes * c.copperRecovery;
    const producedConcentrateTonnes = recoveredCuTonnes / (c.concentrateGradePct / 100);
    const processingCostUsd = feedTonnes * c.processingCostUsdPerTonne;

    const tailingsTonnes = feedTonnes - producedConcentrateTonnes;

    next = {
      ...state,
      cashUsd: state.cashUsd - processingCostUsd,
      oreStockTonnes: state.oreStockTonnes - feedTonnes,
      oreStockCuTonnes: state.oreStockCuTonnes - feedCuTonnes,
      concentrateTonnes: state.concentrateTonnes + producedConcentrateTonnes,
      concentrateCuTonnes: state.concentrateCuTonnes + recoveredCuTonnes,
      tailingsTonnes: state.tailingsTonnes + tailingsTonnes,
    };
  }

  return endIfBankrupt({
    ...next,
    cashUsd: next.cashUsd - c.fixedCostUsdPerDay,
  });
};
