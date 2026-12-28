/**
 * Core loop calibration constants.
 *
 * All values are provisional calibration assumptions (not sourced from a
 * real feasibility study). Units are noted in comments.
 */
import { SCHEMA_VERSION } from '../core/version';

export const GAME_CONFIG = {
  schemaVersion: SCHEMA_VERSION,

  /** Default RNG seed (deterministic replay). */
  defaultSeed: 42,

  /** Campaign start (civil date). */
  startYear: 2027,
  startMonth: 1, // 1-12
  startDay: 1,

  /** Campaign length in days (ticks). Provisional calibration for the 3h playable slice. */
  campaignDays: 120,

  /** Initial treasury, USD. Provisional calibration for the 3h playable slice. */
  initialCashUsd: 8_000_000,

  /** Default company name shown in UI. */
  defaultCompanyName: 'Filon Mining Co.',

  /** Simulation speeds: ticks per real second. */
  speeds: [1, 4, 16] as const,
  defaultSpeed: 1 as 1 | 4 | 16,

  /** Max ticks processed per animation frame to avoid spiral of death. */
  maxTicksPerFrame: 4,

  /** Max days for ADVANCE_DAYS command. */
  maxAdvanceDays: 30,
} as const;

export type SimSpeed = (typeof GAME_CONFIG.speeds)[number];
