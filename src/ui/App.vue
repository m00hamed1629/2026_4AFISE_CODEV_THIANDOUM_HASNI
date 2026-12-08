<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { GAME_CONFIG, type SimSpeed } from '@/engine/config/constants';
import { ENGINE_VERSION, SCHEMA_VERSION } from '@/engine/core/version';
import { renderDebugGrid } from '@/ui/render/debug-grid';
import { useGameLoop } from '@/ui/composables/useGameLoop';
import { useGameStore } from '@/ui/stores/game';

const store = useGameStore();
useGameLoop();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const speeds = GAME_CONFIG.speeds;

function draw(): void {
  if (!canvasRef.value) return;
  renderDebugGrid(canvasRef.value, { tick: store.hud.tick, seed: store.hud.seed });
}

function onResize(): void {
  draw();
}

onMounted(() => {
  draw();
  window.addEventListener('resize', onResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
});

watch(
  () => [store.hud.tick, store.hud.seed],
  () => draw(),
);

function formatCash(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function onSpeed(speed: SimSpeed): void {
  store.setSpeed(speed);
}

function onAdvance(): void {
  store.advanceDays(7);
}

function onSave(): void {
  store.saveLocal();
}

function onLoad(): void {
  store.loadLocal();
}

function onExport(): void {
  const blob = new Blob([store.exportJson()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `filon-save-t${store.hud.tick}-seed${store.hud.seed}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function onImportClick(): void {
  fileInputRef.value?.click();
}

async function onImportFile(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    store.importJson(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'erreur inconnue';
    store.lastError = `Impossible de lire le fichier importé : ${detail}`;
  } finally {
    target.value = '';
  }
}

function onReset(): void {
  store.reset();
}
</script>

<template>
  <div class="page">
    <header class="topbar">
      <div class="brand">
        <p class="eyebrow">Serious game - ENSIM 4A FISE</p>
        <h1>FILON</h1>
        <p class="subtitle">M1 — Boucle de temps, état, déterminisme</p>
      </div>
      <div class="topbar-right">
        <span class="badge" :class="{ paused: store.paused }">
          {{ store.paused ? 'PAUSE' : `SIMULATION x${store.speed}` }}
        </span>
        <span class="version">moteur v{{ ENGINE_VERSION }} · schéma v{{ SCHEMA_VERSION }}</span>
      </div>
    </header>

    <section class="hud" aria-label="Indicateurs de simulation">
      <div class="hud-item">
        <span class="hud-label">Date</span>
        <strong class="hud-value">{{ store.hud.date }}</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Tick</span>
        <strong class="hud-value">{{ store.hud.tick }}</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Trésorerie</span>
        <strong class="hud-value">{{ formatCash(store.hud.cashUsd) }}</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Seed</span>
        <strong class="hud-value">{{ store.hud.seed }}</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Progression</span>
        <strong class="hud-value">{{ Math.round(store.hud.progress * 100) }}%</strong>
      </div>
    </section>

    <section class="controls" aria-label="Contrôles de simulation">
      <div class="control-group">
        <button class="btn primary" type="button" @click="store.togglePause()">
          {{ store.paused ? 'Reprendre' : 'Pause' }}
        </button>
        <button
          v-for="speed in speeds"
          :key="speed"
          class="btn"
          :class="{ active: store.speed === speed }"
          type="button"
          @click="onSpeed(speed)"
        >
          x{{ speed }}
        </button>
        <button class="btn" type="button" @click="onAdvance">+7 jours</button>
      </div>
      <div class="control-group">
        <button class="btn" type="button" @click="onSave">Sauvegarder</button>
        <button class="btn" type="button" @click="onLoad">Charger</button>
        <button class="btn" type="button" @click="onExport">Exporter JSON</button>
        <button class="btn" type="button" @click="onImportClick">Importer JSON</button>
        <button class="btn danger" type="button" @click="onReset">Réinitialiser</button>
        <input
          ref="fileInputRef"
          class="sr-only"
          type="file"
          accept="application/json,.json"
          @change="onImportFile"
        />
      </div>
    </section>

    <p v-if="store.lastError" class="error" role="alert">{{ store.lastError }}</p>

    <main class="workspace">
      <section class="card canvas-card">
        <div class="card-header">
          <h2>Mine (debug 48×48)</h2>
          <span class="muted">Rendu Canvas isolé — aucune géologie en M1</span>
        </div>
        <div class="canvas-wrap">
          <canvas ref="canvasRef" class="mine-canvas" aria-label="Grille de mine 48 par 48" />
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2>État M1</h2>
          <span class="muted">Squelette déterministe</span>
        </div>
        <dl class="state-list">
          <div>
            <dt>Entreprise</dt>
            <dd>{{ store.hud.companyName }}</dd>
          </div>
          <div>
            <dt>Tick</dt>
            <dd>{{ store.hud.tick }}</dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>{{ store.hud.date }}</dd>
          </div>
          <div>
            <dt>Seed</dt>
            <dd>{{ store.hud.seed }}</dd>
          </div>
          <div>
            <dt>Trésorerie</dt>
            <dd>{{ formatCash(store.hud.cashUsd) }}</dd>
          </div>
          <div>
            <dt>Vitesse</dt>
            <dd>x{{ store.speed }}</dd>
          </div>
          <div>
            <dt>Statut</dt>
            <dd>{{ store.paused ? 'En pause' : 'En cours' }}</dd>
          </div>
          <div>
            <dt>Campagne</dt>
            <dd>{{ GAME_CONFIG.campaignDays }} jours</dd>
          </div>
        </dl>
        <p class="note">
          Le moteur tourne dans <code>src/engine/</code> (TypeScript pur). La vue n'applique aucune
          règle métier : elle affiche des sélecteurs et envoie des commandes.
        </p>
      </section>
    </main>
  </div>
</template>

<style scoped>
.page {
  max-width: 1400px;
  margin: 0 auto;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.topbar {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: flex-start;
  flex-wrap: wrap;
}
.eyebrow {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-muted);
}
h1 {
  margin: 0.1rem 0;
  font-size: 2.2rem;
  letter-spacing: 0.08em;
  color: var(--color-accent);
}
.subtitle {
  margin: 0;
  color: var(--color-text-soft);
}
.topbar-right {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.badge {
  padding: 0.35rem 0.8rem;
  border-radius: 999px;
  background: rgb(106 168 121 / 18%);
  border: 1px solid rgb(106 168 121 / 45%);
  color: #9fd3ad;
  font-size: 0.78rem;
  letter-spacing: 0.06em;
}
.badge.paused {
  background: rgb(201 139 74 / 12%);
  border-color: rgb(201 139 74 / 35%);
  color: var(--color-accent-soft);
}
.version {
  color: var(--color-muted);
  font-size: 0.8rem;
}
.hud {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.75rem;
}
.hud-item {
  background: var(--color-panel);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 0.8rem 1rem;
}
.hud-label {
  display: block;
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-muted);
  margin-bottom: 0.25rem;
}
.hud-value {
  font-size: 1.15rem;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}
.controls {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  align-items: center;
}
.control-group {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.btn {
  background: #1d2730;
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 0.55rem 0.9rem;
  font: inherit;
  font-size: 0.88rem;
  cursor: pointer;
}
.btn:hover {
  border-color: #4a5a68;
}
.btn.active,
.btn.primary {
  background: rgb(201 139 74 / 16%);
  border-color: rgb(201 139 74 / 50%);
  color: var(--color-accent-soft);
}
.btn.danger {
  color: #e7b0a8;
}
.error {
  margin: 0;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  background: rgb(180 70 60 / 12%);
  border: 1px solid rgb(180 70 60 / 35%);
  color: #f0c2bc;
}
.workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}
.card {
  background: var(--color-panel);
  border: 1px solid var(--color-border);
  border-radius: 14px;
  padding: 1rem;
}
.card-header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  align-items: baseline;
  margin-bottom: 0.75rem;
  flex-wrap: wrap;
}
.card-header h2 {
  margin: 0;
  font-size: 1rem;
}
.muted {
  color: var(--color-muted);
  font-size: 0.82rem;
}
.canvas-wrap {
  width: 100%;
  max-width: 760px;
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #24303a;
}
.mine-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
.state-list {
  margin: 0;
  display: grid;
  gap: 0.55rem;
}
.state-list > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 0.45rem;
  border-bottom: 1px solid #22303a;
}
.state-list dt {
  color: var(--color-muted);
}
.state-list dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}
.note {
  margin: 1rem 0 0;
  color: var(--color-text-soft);
  font-size: 0.88rem;
  line-height: 1.5;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(1px, 1px, 1px, 1px);
  white-space: nowrap;
  border: 0;
}
code {
  font-family: var(--font-mono);
  color: var(--color-accent-soft);
}
@media (max-width: 980px) {
  .hud {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .workspace {
    grid-template-columns: 1fr;
  }
}
</style>
