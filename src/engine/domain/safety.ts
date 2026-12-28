/** Safety helpers (pure). Provisional game calibration. */
import { GAMEPLAY_CONFIG } from '../config/gameplay';

export type SafetyBudgetLevel = 0 | 1 | 2;

export interface SafetyBudgetOption {
  readonly level: SafetyBudgetLevel;
  readonly label: string;
  readonly dailyCostUsd: number;
  readonly riskReduction: number;
}

export const SAFETY_BUDGET_OPTIONS: readonly SafetyBudgetOption[] = [
  {
    level: 0,
    label: 'Aucune',
    dailyCostUsd: GAMEPLAY_CONFIG.safetyBudgetNoneCostUsdPerDay,
    riskReduction: GAMEPLAY_CONFIG.safetyBudgetNoneReduction,
  },
  {
    level: 1,
    label: 'Standard',
    dailyCostUsd: GAMEPLAY_CONFIG.safetyBudgetStandardCostUsdPerDay,
    riskReduction: GAMEPLAY_CONFIG.safetyBudgetStandardReduction,
  },
  {
    level: 2,
    label: 'Renforcée',
    dailyCostUsd: GAMEPLAY_CONFIG.safetyBudgetReinforcedCostUsdPerDay,
    riskReduction: GAMEPLAY_CONFIG.safetyBudgetReinforcedReduction,
  },
] as const;

export function getSafetyBudgetOption(level: SafetyBudgetLevel): SafetyBudgetOption {
  return SAFETY_BUDGET_OPTIONS[level] as SafetyBudgetOption;
}

export function computeIncidentProbability(
  blocksExtractedToday: number,
  level: SafetyBudgetLevel,
): number {
  const c = GAMEPLAY_CONFIG;
  const pace = Math.max(0, Math.min(1, blocksExtractedToday / c.maxBlocksExtractedPerDay));
  const reduction = getSafetyBudgetOption(level).riskReduction;
  return c.incidentBaseProbabilityPerDay * pace * (1 - reduction);
}
