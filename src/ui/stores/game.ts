import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';

import { GAME_CONFIG, type SimSpeed } from '@/engine/config/constants';
import { applyCommand, type CommandResult } from '@/engine/state/commands';
import { createInitialState } from '@/engine/state/game-state';
import { createSave, deserializeSave, saveToJson } from '@/engine/state/save';
import { selectHud } from '@/engine/state/selectors';
import { applyTick, createTickContext } from '@/engine/sim/tick';
import type { GameState } from '@/engine/state/game-state';

export const STORAGE_KEY = 'filon.save.v1';

export const useGameStore = defineStore('game', () => {
  const state = shallowRef<GameState>(createInitialState());
  const speed = shallowRef<SimSpeed>(GAME_CONFIG.defaultSpeed);
  const paused = shallowRef(true);
  const lastError = shallowRef<string | null>(null);

  const hud = computed(() => selectHud(state.value));

  function clearError(): void {
    lastError.value = null;
  }

  function tickOnce(): void {
    state.value = applyTick(state.value, createTickContext(state.value));
  }

  function setSpeed(next: SimSpeed): void {
    speed.value = next;
  }

  function togglePause(): void {
    paused.value = !paused.value;
    lastError.value = null;
  }

  function pause(): void {
    paused.value = true;
  }

  function advanceDays(days: number): CommandResult {
    const result = applyCommand(state.value, { type: 'ADVANCE_DAYS', days });
    if (result.ok) {
      state.value = result.state;
      lastError.value = null;
    } else {
      lastError.value = result.error;
    }
    return result;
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
      const raw = localStorage.getItem(STORAGE_KEY);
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
      paused.value = true;
      lastError.value = null;
      return true;
    } catch (error) {
      lastError.value = error instanceof Error ? error.message : 'Sauvegarde invalide.';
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
    clearError,
    tickOnce,
    setSpeed,
    togglePause,
    pause,
    advanceDays,
    saveLocal,
    loadLocal,
    exportJson,
    importJson,
    reset,
  };
});
