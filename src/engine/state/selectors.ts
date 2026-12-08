import { GAME_CONFIG } from '../config/constants';
import { formatGameDate } from '../core/date';
import type { GameState } from './game-state';

export interface HudViewModel {
  readonly tick: number;
  readonly date: string;
  readonly cashUsd: number;
  readonly companyName: string;
  readonly seed: number;
  readonly progress: number;
}

const hudCache = new WeakMap<GameState, HudViewModel>();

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
  };
  hudCache.set(state, hud);
  return hud;
}
