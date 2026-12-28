import { describe, expect, it } from 'vitest';

import { GAMEPLAY_CONFIG } from '../../engine/config/gameplay';
import { getCopperPriceUsdPerTonne, quoteConcentrateSale } from '../../engine/domain/market';
import { applyCommand } from '../../engine/state/commands';
import { createInitialState } from '../../engine/state/game-state';

describe('market', () => {
  it('produces a deterministic price constant over a 30-day period', () => {
    const c = GAMEPLAY_CONFIG;
    const price = getCopperPriceUsdPerTonne(42, 0);
    expect(getCopperPriceUsdPerTonne(42, 0)).toBe(price);
    expect(getCopperPriceUsdPerTonne(42, c.marketPeriodDays - 1)).toBe(price);
    expect(price).toBeGreaterThanOrEqual(
      c.copperPriceBaseUsdPerTonne * (1 - c.copperPriceVariation),
    );
    expect(price).toBeLessThanOrEqual(c.copperPriceBaseUsdPerTonne * (1 + c.copperPriceVariation));
    expect(getCopperPriceUsdPerTonne(43, 0)).not.toBe(price);
  });

  it('quotes the net proceeds using payability, treatment charge and royalty', () => {
    const c = GAMEPLAY_CONFIG;
    const price = 10_000;
    const state = {
      ...createInitialState({ seed: 42 }),
      concentrateTonnes: 100,
      concentrateCuTonnes: 25,
    };
    const quote = quoteConcentrateSale(state, price);

    expect(quote.payableCuTonnes).toBe(25 * c.copperPayability);
    expect(quote.grossRevenueUsd).toBe(25 * c.copperPayability * price);
    expect(quote.treatmentChargeUsd).toBe(100 * c.treatmentChargeUsdPerTonneConcentrate);
    expect(quote.royaltyUsd).toBe(quote.grossRevenueUsd * c.royaltyRate);
    expect(quote.proceedsUsd).toBe(
      quote.grossRevenueUsd - quote.treatmentChargeUsd - quote.royaltyUsd,
    );
  });

  it('sells the whole concentrate stock and updates cash and sold copper', () => {
    const base = createInitialState({ seed: 42 });
    const price = getCopperPriceUsdPerTonne(base.seed, base.tick);
    const state = {
      ...base,
      concentrateTonnes: 120,
      concentrateCuTonnes: 30,
    };
    const quote = quoteConcentrateSale(state, price);

    const result = applyCommand(state, { type: 'SELL_CONCENTRATE' });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.state.cashUsd).toBe(state.cashUsd + quote.proceedsUsd);
    expect(result.state.concentrateTonnes).toBe(0);
    expect(result.state.concentrateCuTonnes).toBe(0);
    expect(result.state.copperSoldTonnes).toBe(30);
  });

  it('rejects a sale with no concentrate', () => {
    const state = createInitialState({ seed: 42 });
    const result = applyCommand(state, { type: 'SELL_CONCENTRATE' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('NO_CONCENTRATE');
      expect(result.state).toBe(state);
    }
  });
});
