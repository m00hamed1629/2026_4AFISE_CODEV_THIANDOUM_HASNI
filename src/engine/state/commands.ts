import { GAME_CONFIG } from '../config/constants';
import { applyTick, createTickContext } from '../sim/tick';
import type { GameState } from './game-state';

export type Command = { readonly type: 'ADVANCE_DAYS'; readonly days: number };

export type CommandErrorCode = 'INVALID_COMMAND' | 'INVALID_DAYS' | 'UNKNOWN_COMMAND';

export interface CommandSuccess {
  readonly ok: true;
  readonly state: GameState;
}

export interface CommandFailure {
  readonly ok: false;
  readonly state: GameState;
  readonly error: string;
  readonly code: CommandErrorCode;
}

export type CommandResult = CommandSuccess | CommandFailure;

function fail(state: GameState, code: CommandErrorCode, error: string): CommandFailure {
  return { ok: false, state, code, error };
}

function isAdvanceDaysCommand(command: Command): command is { type: 'ADVANCE_DAYS'; days: number } {
  return command.type === 'ADVANCE_DAYS';
}

export function applyCommand(state: GameState, command: Command): CommandResult {
  if (!isAdvanceDaysCommand(command)) {
    return fail(
      state,
      'UNKNOWN_COMMAND',
      `Unknown command type: ${String((command as { type?: unknown }).type)}`,
    );
  }

  const { days } = command;
  if (!Number.isInteger(days) || days < 1 || days > GAME_CONFIG.maxAdvanceDays) {
    return fail(
      state,
      'INVALID_DAYS',
      `ADVANCE_DAYS.days must be an integer between 1 and ${GAME_CONFIG.maxAdvanceDays}`,
    );
  }

  let next = state;
  for (let i = 0; i < days; i += 1) {
    next = applyTick(next, createTickContext(next));
  }

  return { ok: true, state: next };
}
