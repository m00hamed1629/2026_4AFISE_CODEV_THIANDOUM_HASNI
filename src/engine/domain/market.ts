/**
 * Simplified copper market and concentrate sale quote.
 * Monthly price derives only from the seeded RNG; no network, no Date.
 */
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { rng } from '../core/rng';
import type { GameState } from '../state/game-state';

export interface SaleQuote {
  readonly copperPriceUsdPerTonne: number;
  readonly concentrateTonnes: number;
  readonly concentrateCuTonnes: number;
  readonly payableCuTonnes: number;
  readonly grossRevenueUsd: number;
  readonly treatmentChargeUsd: number;
  readonly royaltyUsd: number;
  readonly proceedsUsd: number;
}

export function marketPeriod(tick: number): number {
  return Math.floor(tick / GAMEPLAY_CONFIG.marketPeriodDays);
}

export function getCopperPriceUsdPerTonne(seed: number, tick: number): number {
  const c = GAMEPLAY_CONFIG;
  const wave = 2 * rng(seed, 'market', marketPeriod(tick), 0) - 1;
  return c.copperPriceBaseUsdPerTonne * (1 + c.copperPriceVariation * wave);
}

export function quoteConcentrateSale(
  state: Pick<GameState, 'concentrateTonnes' | 'concentrateCuTonnes' | 'seed' | 'tick'>,
  copperPriceUsdPerTonne = getCopperPriceUsdPerTonne(state.seed, state.tick),
): SaleQuote {
  const c = GAMEPLAY_CONFIG;
  const payableCuTonnes = state.concentrateCuTonnes * c.copperPayability;
  const grossRevenueUsd = payableCuTonnes * copperPriceUsdPerTonne;
  const treatmentChargeUsd = state.concentrateTonnes * c.treatmentChargeUsdPerTonneConcentrate;
  const royaltyUsd = grossRevenueUsd * c.royaltyRate;
  return {
    copperPriceUsdPerTonne,
    concentrateTonnes: state.concentrateTonnes,
    concentrateCuTonnes: state.concentrateCuTonnes,
    payableCuTonnes,
    grossRevenueUsd,
    treatmentChargeUsd,
    royaltyUsd,
    proceedsUsd: grossRevenueUsd - treatmentChargeUsd - royaltyUsd,
  };
}
