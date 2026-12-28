/**
 * Calibration parameters for the 3h playable slice.
 *
 * Every number is a provisional game calibration, NOT a sourced engineering
 * or market datum. Units and assumptions are stated on each field.
 */
import { GEOLOGY_VERSION } from '../core/version';

export const GAMEPLAY_CONFIG = {
  /** Version of the deterministic grade generator. */
  geologyVersion: GEOLOGY_VERSION,

  /** Deposit geometry: 12 x 12 columns x 3 benches (dimensionless counts). */
  gridSize: 12,
  benchCount: 3,
  macroCellSize: 2,

  /** Mass of one block, tonnes (order of magnitude, to source). */
  blockTonnes: 10_000,

  /** Copper grade bounds, % mass (provisional porphyry calibration, to source). */
  gradeMinPct: 0.08,
  gradeMaxPct: 0.85,
  macroWeight: 0.65,
  detailWeight: 0.35,

  /** Geological classification thresholds, % Cu (game calibration, fixed). */
  oreCutoffGradePct: 0.3,
  gradeLowUpperPct: 0.45,
  gradeMediumUpperPct: 0.6,

  /** Player-selectable economic cutoff, % Cu (provisional game calibration). */
  cutoffMinPct: 0.1,
  cutoffMaxPct: 0.6,
  cutoffStepPct: 0.05,
  defaultCutoffGradePct: 0.3,

  /** Daily extraction cap, blocks (3 x 10 000 t = 30 000 t/day). */
  maxBlocksExtractedPerDay: 3,

  /** Mining and hauling costs, USD/t (order of magnitude, to source). */
  extractionCostUsdPerTonne: 2.5,
  haulingCostUsdPerTonne: 1.5,

  /** Aggregated treatment plant, tonnes/day and USD/t (game calibration). */
  plantCapacityTonnesPerDay: 20_000,
  processingCostUsdPerTonne: 9,
  copperRecovery: 0.88,
  concentrateGradePct: 25,

  /** Fixed daily site cost, USD/day (game calibration). */
  fixedCostUsdPerDay: 50_000,

  /** Closure provision, USD/t of waste rock accumulated (provisional game value). */
  rehabilitationCostUsdPerTonneWaste: 4,

  /** Safety: base incident probability at full extraction pace, per day (provisional). */
  incidentBaseProbabilityPerDay: 0.04,
  /** Incident direct cost, USD (provisional game value). */
  incidentCostUsd: 200_000,
  /** Prevention levels: daily USD cost and risk reduction factor (provisional). */
  safetyBudgetNoneCostUsdPerDay: 0,
  safetyBudgetNoneReduction: 0,
  safetyBudgetStandardCostUsdPerDay: 15_000,
  safetyBudgetStandardReduction: 0.4,
  safetyBudgetReinforcedCostUsdPerDay: 35_000,
  safetyBudgetReinforcedReduction: 0.7,

  /** Monthly copper price, USD/t and relative variation (game calibration). */
  copperPriceBaseUsdPerTonne: 9_000,
  copperPriceVariation: 0.2,
  marketPeriodDays: 30,

  /** Concentrate sales terms (simplified, game calibration). */
  copperPayability: 0.965,
  treatmentChargeUsdPerTonneConcentrate: 100,
  /** Royalty on gross sales revenue (provisional game calibration, to source). */
  royaltyRate: 0.03,

  /** Plant breakdown: Bernoulli probability/day, days down, repair USD. */
  breakdownProbabilityPerDay: 0.03,
  breakdownDurationDays: 2,
  breakdownRepairCostUsd: 300_000,

  /** Preventive maintenance: daily program cost and breakdown probability reduction (provisional). */
  preventiveMaintenanceCostUsdPerDay: 20_000,
  preventiveMaintenanceBreakdownReduction: 0.65,

  /** Demo score target: net profit vs initial treasury, USD (provisional). */
  profitTargetUsd: 40_000_000,

  /** Demo score: weights of the four measured components (provisional). */
  econWeight: 0.35,
  exploitationWeight: 0.2,
  safetyWeight: 0.25,
  environmentWeight: 0.2,

  /** Demo score: blocks extracted for full activity factor (provisional). */
  activityReferenceBlocks: 60,

  /** Demo score: environment intensity, (waste + tailings) t per t Cu sold (provisional). */
  envIntensityFullTonnesPerTonneCu: 150,
  envIntensityZeroTonnesPerTonneCu: 400,

  /** Demo score: safety incidents per 100 extracted blocks (provisional). */
  safetyIncidentRateFullPer100Blocks: 0,
  safetyIncidentRateZeroPer100Blocks: 2,
} as const;
