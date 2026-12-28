import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';

import { GAME_CONFIG, type SimSpeed } from '@/engine/config/constants';
import { applyCommand, type CommandResult } from '@/engine/state/commands';
import { createInitialState, type GameState } from '@/engine/state/game-state';
import { createSave, deserializeSave, saveToJson } from '@/engine/state/save';
import { selectHud, selectMineGrid, selectOperations } from '@/engine/state/selectors';
import { computeScore } from '@/engine/domain/scoring';
import { applyTick, createTickContext } from '@/engine/sim/tick';

export const STORAGE_KEY = 'filon.save.v2';
export const LEGACY_STORAGE_KEY = 'filon.save.v1';

export const useGameStore = defineStore('game', () => {
  const state = shallowRef<GameState>(createInitialState());
  const speed = shallowRef<SimSpeed>(GAME_CONFIG.defaultSpeed);
  const paused = shallowRef(true);
  const lastError = shallowRef<string | null>(null);

  const hud = computed(() => selectHud(state.value));
  const mineGrid = computed(() => selectMineGrid(state.value));
  const operations = computed(() => selectOperations(state.value));
  const score = computed(() => computeScore(state.value));

  function clearError(): void {
    lastError.value = null;
  }

  function commitResult(result: CommandResult): CommandResult {
    if (result.ok) {
      state.value = result.state;
      lastError.value = null;
      if (result.state.endReason !== null) paused.value = true;
    } else {
      lastError.value = result.error;
    }
    return result;
  }

  function tickOnce(): void {
    if (state.value.endReason !== null) {
      paused.value = true;
      return;
    }
    const next = applyTick(state.value, createTickContext(state.value));
    state.value = next;
    if (next.endReason !== null) paused.value = true;
  }

  function advanceDays(days: number): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'ADVANCE_DAYS', days }));
  }

  function extractBlock(x: number, y: number): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'EXTRACT_BLOCK', x, y }));
  }

  function sellConcentrate(): CommandResult {
    return commitResult(applyCommand(state.value, { type: 'SELL_CONCENTRATE' }));
  }

  function setSpeed(next: SimSpeed): void {
    speed.value = next;
  }

  function togglePause(): void {
    if (state.value.endReason !== null) return;
    paused.value = !paused.value;
    lastError.value = null;
  }

  function pause(): void {
    paused.value = true;
  }

  function saveLocal(): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, saveToJson(createSave(state.value)));
      lastError.value = null;
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'erreur inconnue';
      lastError.value = `Impossible d'enregistrer la sauvegarde locale : ${detail}`;
      return false;
    }
  }

  function loadLocal(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) {
        lastError.value = 'Aucune sauvegarde locale trouvée.';
        return false;
      }
      return importJson(raw);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'erreur inconnue';
      lastError.value = `Impossible de lire la sauvegarde locale : ${detail}`;
      return false;
    }
  }

  function exportJson(): string {
    return saveToJson(createSave(state.value));
  }

  function importJson(json: string): boolean {
    try {
      const save = deserializeSave(json);
      state.value = save.state;
      paused.value = save.state.endReason !== null;
      lastError.value = null;
      return true;
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Sauvegarde invalide.';
      lastError.value = detail;
      return false;
    }
  }

  function reset(seed = GAME_CONFIG.defaultSeed): void {
    state.value = createInitialState({ seed });
    paused.value = true;
    speed.value = GAME_CONFIG.defaultSpeed;
    lastError.value = null;
  }

  return {
    state,
    speed,
    paused,
    lastError,
    hud,
    mineGrid,
    operations,
    score,
    clearError,
    tickOnce,
    setSpeed,
    togglePause,
    pause,
    advanceDays,
    extractBlock,
    sellConcentrate,
    saveLocal,
    loadLocal,
    exportJson,
    importJson,
    reset,
  };
});
