import { GAME_CONFIG } from '../config/constants';

export interface GameState {
  readonly schemaVersion: number;
  readonly seed: number;
  readonly tick: number;
  readonly cashUsd: number;
  readonly companyName: string;
}

export interface CreateInitialStateOptions {
  readonly seed?: number;
  readonly companyName?: string;
  readonly cashUsd?: number;
}

export function createInitialState(options: CreateInitialStateOptions = {}): GameState {
  return {
    schemaVersion: GAME_CONFIG.schemaVersion,
    seed: options.seed ?? GAME_CONFIG.defaultSeed,
    tick: 0,
    cashUsd: options.cashUsd ?? GAME_CONFIG.initialCashUsd,
    companyName: options.companyName ?? GAME_CONFIG.defaultCompanyName,
  };
}
