<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { GAME_CONFIG, type SimSpeed } from '@/engine/config/constants';
import { GAMEPLAY_CONFIG } from '@/engine/config/gameplay';
import { ENGINE_VERSION, SCHEMA_VERSION } from '@/engine/core/version';
import {
  TERRAIN_CONFIG,
  cellFromPointer,
  isNearPlant,
  pitCellFromTerrain,
  renderMineMap,
  type MineMapGeometry,
} from '@/ui/render/mine-map';
import { useGameLoop } from '@/ui/composables/useGameLoop';
import { useGameStore } from '@/ui/stores/game';

const store = useGameStore();
useGameLoop();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const speeds = GAME_CONFIG.speeds;
const character = ref<{ x: number; y: number }>({
  x: TERRAIN_CONFIG.start.x,
  y: TERRAIN_CONFIG.start.y,
});
const MOVE_KEYS: Readonly<Record<string, { dx: number; dy: number }>> = {
  ArrowUp: { dx: 0, dy: -1 },
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
};
const TUTORIAL_STEPS = [
  {
    title: 'Se déplacer',
    text: 'Utilisez les flèches du clavier pour déplacer le mineur sur la carte (fosse, usine, bureau, verse).',
  },
  {
    title: 'Extraire',
    text: 'Cliquez sur un bloc de la fosse ou placez le mineur dessus puis appuyez sur Entrée, dans la limite de 3 blocs par jour.',
  },
  {
    title: 'Avancer le temps',
    text: 'Utilisez Pause / Reprendre, les vitesses x1, x4, x16 ou le bouton « +7 jours » pour laisser l’usine traiter le minerai.',
  },
  {
    title: 'Vendre',
    text: 'Quand du concentré est disponible, cliquez sur « Vendre concentré » ou approchez le mineur de l’usine puis appuyez sur Entrée (redevance de 3 %).',
  },
] as const;
const tutorialStep = ref(0);
const tutorialVisible = ref(true);
const currentTutorialStep = computed(() => TUTORIAL_STEPS[tutorialStep.value] ?? TUTORIAL_STEPS[0]);

function nextTutorialStep(): void {
  if (tutorialStep.value >= TUTORIAL_STEPS.length - 1) {
    tutorialVisible.value = false;
    return;
  }
  tutorialStep.value += 1;
}

function skipTutorial(): void {
  tutorialVisible.value = false;
}

let geometry: MineMapGeometry = { originX: 0, originY: 0, cellSize: 0, boardSize: 0 };

function draw(): void {
  if (!canvasRef.value) return;
  geometry = renderMineMap(canvasRef.value, store.mineGrid, character.value);
}

function onResize(): void {
  draw();
}

function onCanvasClick(event: MouseEvent): void {
  if (!canvasRef.value) return;
  canvasRef.value.focus({ preventScroll: true });
  const rect = canvasRef.value.getBoundingClientRect();
  const cell = cellFromPointer(geometry, event.clientX - rect.left, event.clientY - rect.top);
  if (!cell) return;
  const pitCell = pitCellFromTerrain(cell.x, cell.y);
  if (pitCell) store.extractBlock(pitCell.x, pitCell.y);
}

function moveCharacter(dx: number, dy: number): void {
  const size = TERRAIN_CONFIG.size;
  const x = Math.min(size - 1, Math.max(0, character.value.x + dx));
  const y = Math.min(size - 1, Math.max(0, character.value.y + dy));
  if (x !== character.value.x || y !== character.value.y) {
    character.value = { x, y };
  }
}

function interactAtCharacter(): void {
  if (isNearPlant(character.value.x, character.value.y)) {
    store.sellConcentrate();
    return;
  }
  const pitCell = pitCellFromTerrain(character.value.x, character.value.y);
  if (pitCell) store.extractBlock(pitCell.x, pitCell.y);
}

function onKeydown(event: KeyboardEvent): void {
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')
  ) {
    return;
  }

  const move = MOVE_KEYS[event.key];
  if (move) {
    event.preventDefault();
    moveCharacter(move.dx, move.dy);
    return;
  }

  if (event.key === 'Enter' && !(target instanceof HTMLButtonElement)) {
    event.preventDefault();
    interactAtCharacter();
  }
}

onMounted(() => {
  draw();
  canvasRef.value?.focus({ preventScroll: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  window.removeEventListener('keydown', onKeydown);
});

watch(
  () => [store.mineGrid, store.hud.seed, character.value.x, character.value.y],
  () => draw(),
);

function formatCash(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatTonnes(value: number): string {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value);
}

function onSpeed(speed: SimSpeed): void {
  store.setSpeed(speed);
}

function onAdvance(): void {
  store.advanceDays(7);
}

function onSell(): void {
  store.sellConcentrate();
}

const cutoffOptions: number[] = [];
for (
  let v = GAMEPLAY_CONFIG.cutoffMinPct;
  v <= GAMEPLAY_CONFIG.cutoffMaxPct + 0.001;
  v += GAMEPLAY_CONFIG.cutoffStepPct
) {
  cutoffOptions.push(Math.round(v * 100) / 100);
}

function onCutoffChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  store.setCutoff(Number(target.value));
}

function onSafetyChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  store.setSafetyBudget(Number(target.value) as 0 | 1 | 2);
}

function onMaintenanceChange(event: Event): void {
  const target = event.target as HTMLSelectElement;
  store.setPreventiveMaintenance(target.value === 'on');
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
        <p class="subtitle">Tranche jouable 3 h - mine à ciel ouvert Cu</p>
      </div>
      <div class="topbar-right">
        <span class="badge" :class="{ paused: store.paused }">
          {{ store.paused ? 'PAUSE' : `SIMULATION x${store.speed}` }}
        </span>
        <span class="version">moteur v{{ ENGINE_VERSION }} · schéma v{{ SCHEMA_VERSION }}</span>
      </div>
    </header>

    <section
      v-if="tutorialVisible"
      class="card tutorial-card"
      role="dialog"
      aria-label="Tutoriel de démarrage"
    >
      <div class="card-header">
        <h2>Tutoriel de démarrage ({{ tutorialStep + 1 }}/{{ TUTORIAL_STEPS.length }})</h2>
        <span class="muted">{{ currentTutorialStep.title }}</span>
      </div>
      <p class="tutorial-text">{{ currentTutorialStep.text }}</p>
      <div class="tutorial-actions">
        <button class="btn primary" type="button" @click="nextTutorialStep">Suivant</button>
        <button class="btn" type="button" @click="skipTutorial">Passer</button>
      </div>
    </section>

    <section class="hud" aria-label="Indicateurs de simulation">
      <div class="hud-item">
        <span class="hud-label">Date</span>
        <strong class="hud-value">{{ store.hud.date }}</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Trésorerie</span>
        <strong class="hud-value">{{ formatCash(store.hud.cashUsd) }}</strong>
      </div>
      <div
        class="hud-item"
        :class="{ capped: store.hud.extractionUsedToday >= store.hud.extractionLimitPerDay }"
      >
        <span class="hud-label">Extraction aujourd'hui</span>
        <strong class="hud-value">
          {{ store.hud.extractionUsedToday }}/{{ store.hud.extractionLimitPerDay }} blocs
        </strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Prix Cu (periodique)</span>
        <strong class="hud-value"
          >{{ formatCash(store.operations.copperPriceUsdPerTonne) }}/t</strong
        >
      </div>
      <div class="hud-item">
        <span class="hud-label">Score (démo)</span>
        <strong class="hud-value">{{ store.score.score }}/1000</strong>
      </div>
      <div class="hud-item">
        <span class="hud-label">Progression</span>
        <strong class="hud-value">{{ store.hud.tick }}/{{ GAME_CONFIG.campaignDays }} j</strong>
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
        <button class="btn accent" type="button" @click="onSell">Vendre concentré</button>
      </div>
      <div class="control-group cutoff-group">
        <label class="cutoff-label" for="cutoff-select">Seuil de coupure</label>
        <select
          id="cutoff-select"
          class="btn"
          :value="store.hud.cutoffGradePct"
          @change="onCutoffChange"
        >
          <option v-for="value in cutoffOptions" :key="value" :value="value">
            {{ value.toFixed(2) }} % Cu
          </option>
        </select>
        <span class="muted cutoff-help"
          >Minerai si teneur &ge; seuil ; sinon stérile. Les blocs déjà extraits ne changent
          pas.</span
        >
      </div>
      <div class="control-group cutoff-group">
        <label class="cutoff-label" for="safety-select">Prévention sécurité</label>
        <select
          id="safety-select"
          class="btn"
          :value="store.state.safetyBudgetLevel"
          @change="onSafetyChange"
        >
          <option :value="0">Aucune (0 USD/j)</option>
          <option :value="1">Standard (15 000 USD/j, -40 % risque)</option>
          <option :value="2">Renforcée (35 000 USD/j, -70 % risque)</option>
        </select>
        <span class="muted cutoff-help"
          >Risque d'incident proportionnel aux blocs extraits du jour (max 4 %/j sans prévention,
          200 000 USD/incident).</span
        >
      </div>
      <div class="control-group cutoff-group">
        <label class="cutoff-label" for="maintenance-select">Maintenance préventive</label>
        <select
          id="maintenance-select"
          class="btn"
          :value="store.state.preventiveMaintenanceEnabled ? 'on' : 'off'"
          @change="onMaintenanceChange"
        >
          <option value="off">Corrective seule (0 USD/j)</option>
          <option value="on">
            Préventive ({{ formatCash(GAMEPLAY_CONFIG.preventiveMaintenanceCostUsdPerDay) }}/j, -{{
              Math.round(GAMEPLAY_CONFIG.preventiveMaintenanceBreakdownReduction * 100)
            }}
            % pannes)
          </option>
        </select>
        <span class="muted cutoff-help"
          >Réduit la probabilité de panne d'usine (3 %/j de base) contre un coût quotidien.</span
        >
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

    <details class="help-panel">
      <summary>Aide et règles du jeu</summary>
      <dl class="help-list">
        <div>
          <dt>But du jeu</dt>
          <dd>
            Diriger l'exploitation pendant {{ GAME_CONFIG.campaignDays }} jours : extraire le
            minerai, vendre le concentré, rester solvable et limiter les incidents et les déchets
            pour obtenir le meilleur score.
          </dd>
        </div>
        <div>
          <dt>Flèches et Entrée</dt>
          <dd>
            Les flèches déplacent le mineur sur la carte. Entrée extrait le bloc de la fosse sous le
            mineur ou vend le concentré à proximité de l'usine ; le clic extrait aussi un bloc.
          </dd>
        </div>
        <div>
          <dt>Seuil de coupure</dt>
          <dd>
            Un bloc est envoyé à l'usine comme minerai si sa teneur est supérieure ou égale au seuil
            ({{ GAMEPLAY_CONFIG.cutoffMinPct.toFixed(2) }}–{{
              GAMEPLAY_CONFIG.cutoffMaxPct.toFixed(2)
            }}
            % Cu) ; sinon il part en stérile. Les blocs déjà extraits ne changent pas.
          </dd>
        </div>
        <div>
          <dt>Prévention</dt>
          <dd>
            Le budget de prévention sécurité réduit le risque d'incident proportionnellement aux
            blocs extraits du jour, contre un coût quotidien (aucune :
            {{ formatCash(GAMEPLAY_CONFIG.safetyBudgetNoneCostUsdPerDay) }}/j, standard :
            {{ formatCash(GAMEPLAY_CONFIG.safetyBudgetStandardCostUsdPerDay) }}/j pour -{{
              Math.round(GAMEPLAY_CONFIG.safetyBudgetStandardReduction * 100)
            }}
            %, renforcée :
            {{ formatCash(GAMEPLAY_CONFIG.safetyBudgetReinforcedCostUsdPerDay) }}/j pour -{{
              Math.round(GAMEPLAY_CONFIG.safetyBudgetReinforcedReduction * 100)
            }}
            %). Un incident coûte {{ formatCash(GAMEPLAY_CONFIG.incidentCostUsd) }}.
          </dd>
        </div>
        <div>
          <dt>Maintenance</dt>
          <dd>
            La maintenance préventive coûte
            {{ formatCash(GAMEPLAY_CONFIG.preventiveMaintenanceCostUsdPerDay) }}/j et réduit de
            {{ Math.round(GAMEPLAY_CONFIG.preventiveMaintenanceBreakdownReduction * 100) }} % la
            probabilité de panne d'usine ({{
              Math.round(GAMEPLAY_CONFIG.breakdownProbabilityPerDay * 100)
            }}
            %/j de base). Une panne immobilise l'usine
            {{ GAMEPLAY_CONFIG.breakdownDurationDays }} jours et coûte
            {{ formatCash(GAMEPLAY_CONFIG.breakdownRepairCostUsd) }}.
          </dd>
        </div>
        <div>
          <dt>Redevance</dt>
          <dd>
            Une redevance de {{ Math.round(GAMEPLAY_CONFIG.royaltyRate * 100) }} % est prélevée sur
            le chiffre d'affaires brut de chaque vente de concentré.
          </dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd>
            Score de démonstration sur 1000, non officiel (calibration provisoire) : Économie
            {{ Math.round(GAMEPLAY_CONFIG.econWeight * 100) }} % (profit net après réhabilitation
            rapporté à l'objectif de {{ formatCash(GAMEPLAY_CONFIG.profitTargetUsd) }}) ·
            Exploitation {{ Math.round(GAMEPLAY_CONFIG.exploitationWeight * 100) }} % (Cu vendu / Cu
            extrait, pondéré par l'activité) · Sécurité
            {{ Math.round(GAMEPLAY_CONFIG.safetyWeight * 100) }} % (incidents pour 100 blocs
            extraits) · Environnement {{ Math.round(GAMEPLAY_CONFIG.environmentWeight * 100) }} %
            (stériles + résidus / t de Cu vendu, plein score à ≤
            {{ GAMEPLAY_CONFIG.envIntensityFullTonnesPerTonneCu }} t/t, nul à ≥
            {{ GAMEPLAY_CONFIG.envIntensityZeroTonnesPerTonneCu }} t/t).
          </dd>
        </div>
      </dl>
    </details>

    <p v-if="store.lastError" class="error" role="alert">{{ store.lastError }}</p>

    <main class="workspace">
      <section class="card canvas-card">
        <div class="card-header">
          <h2>Carte de la mine · gradin supérieur</h2>
          <span class="muted"
            >Flèches : déplacer · Entrée : extraire dans la fosse ou vendre près de l'usine · clic :
            extraire (max {{ GAMEPLAY_CONFIG.maxBlocksExtractedPerDay }}/jour)</span
          >
        </div>
        <div class="canvas-wrap">
          <canvas
            ref="canvasRef"
            class="mine-canvas"
            tabindex="0"
            aria-label="Carte de la mine"
            @click="onCanvasClick"
          />
        </div>
        <div class="legend" aria-label="Légende des teneurs en cuivre">
          <span
            ><i class="swatch waste" /> Stérile &lt;
            {{ GAMEPLAY_CONFIG.oreCutoffGradePct.toFixed(2) }} %</span
          >
          <span
            ><i class="swatch low" /> {{ GAMEPLAY_CONFIG.oreCutoffGradePct.toFixed(2) }}–{{
              GAMEPLAY_CONFIG.gradeLowUpperPct.toFixed(2)
            }}
            %</span
          >
          <span
            ><i class="swatch medium" /> {{ GAMEPLAY_CONFIG.gradeLowUpperPct.toFixed(2) }}–{{
              GAMEPLAY_CONFIG.gradeMediumUpperPct.toFixed(2)
            }}
            %</span
          >
          <span
            ><i class="swatch high" /> ≥
            {{ GAMEPLAY_CONFIG.gradeMediumUpperPct.toFixed(2) }} %</span
          >
        </div>
        <p class="muted legend-note">
          Terrain : pistes, fosse 12 × 12, usine, bureau, verse. Couleurs = classes géologiques
          fixes. Texte pâle = envoyé à l'usine (teneur ≥ seuil
          {{ store.hud.cutoffGradePct.toFixed(2) }} %) ; texte foncé = stérile. Le mineur se déplace
          avec les flèches ; Entrée vend le concentré à proximité de l'usine.
        </p>
      </section>

      <section class="card">
        <div class="card-header">
          <h2>Exploitation</h2>
          <span class="muted">Seed {{ store.hud.seed }}</span>
        </div>
        <dl class="state-list">
          <div>
            <dt>Blocs extraits</dt>
            <dd>{{ store.mineGrid.extractedBlocks }}</dd>
          </div>
          <div>
            <dt>Stock minerai</dt>
            <dd>
              {{ formatTonnes(store.operations.oreStockTonnes) }} t ({{
                store.operations.oreGradePct.toFixed(2)
              }}
              % Cu)
            </dd>
          </div>
          <div>
            <dt>Concentré disponible</dt>
            <dd>{{ formatTonnes(store.operations.concentrateTonnes) }} t</dd>
          </div>
          <div>
            <dt>Recette vente estimée</dt>
            <dd>{{ formatCash(store.operations.saleQuote.proceedsUsd) }}</dd>
          </div>
          <div>
            <dt>Redevance sur ventes ({{ Math.round(GAMEPLAY_CONFIG.royaltyRate * 100) }} %)</dt>
            <dd>{{ formatCash(store.operations.saleQuote.royaltyUsd) }}</dd>
          </div>
          <div>
            <dt>Usine</dt>
            <dd>
              {{
                store.operations.plantDownDays > 0
                  ? `En panne (${store.operations.plantDownDays} j restants)`
                  : 'En service'
              }}
              · {{ store.operations.breakdownCount }}
              {{ store.operations.breakdownCount > 1 ? 'pannes' : 'panne' }} · maintenance
              {{ store.operations.preventiveMaintenanceEnabled ? 'préventive' : 'corrective' }}
              ({{ formatCash(store.operations.maintenanceDailyCostUsd) }}/j, risque
              {{ store.operations.breakdownRiskPct.toFixed(1) }} %/j)
            </dd>
          </div>
          <div>
            <dt>Sécurité</dt>
            <dd>
              {{ store.operations.incidentCount }} incident(s) — risque du jour
              {{ store.operations.incidentRiskPct.toFixed(1) }} % — prévention
              {{ store.operations.safetyDailyCostUsd.toLocaleString('fr-FR') }} USD/j
            </dd>
          </div>
          <div>
            <dt>Cu extrait / vendu</dt>
            <dd>
              {{ formatTonnes(store.operations.copperMinedTonnes) }} /
              {{ formatTonnes(store.operations.copperSoldTonnes) }} t
            </dd>
          </div>
          <div>
            <dt>Stériles / résidus</dt>
            <dd>
              {{ formatTonnes(store.state.wasteTonnes) }} /
              {{ formatTonnes(store.state.tailingsTonnes) }} t
            </dd>
          </div>
          <div>
            <dt>Coût de réhabilitation</dt>
            <dd>{{ formatCash(store.score.rehabilitationCostUsd) }}</dd>
          </div>
          <div>
            <dt>Profit net (après réhab.)</dt>
            <dd>{{ formatCash(store.score.netResultUsd) }}</dd>
          </div>
          <div>
            <dt>Intensité déchets / Cu vendu</dt>
            <dd>{{ store.score.envIntensityTonnesPerTonneCu.toFixed(0) }} t/t</dd>
          </div>
          <div>
            <dt>Incidents / 100 blocs</dt>
            <dd>{{ store.score.incidentRatePer100Blocks.toFixed(2) }}</dd>
          </div>
          <div>
            <dt>Score démo (/1000)</dt>
            <dd>
              <strong>{{ store.score.score }}</strong> — Économie
              {{ Math.round(store.score.economy * 100) }} % · Exploitation
              {{ Math.round(store.score.exploitation * 100) }} % · Sécurité
              {{ Math.round(store.score.safety * 100) }} % · Environnement
              {{ Math.round(store.score.environment * 100) }} %
            </dd>
          </div>
        </dl>
        <p class="note">
          Chaque bloc fait {{ formatTonnes(GAMEPLAY_CONFIG.blockTonnes) }} t. L'usine traite jusqu'à
          {{ formatTonnes(GAMEPLAY_CONFIG.plantCapacityTonnesPerDay) }} t/j ; la vente est manuelle.
          Score de démonstration non officiel (valeurs de calibration provisoires, non sourcées) :
          Économie 35 % (profit net après réhabilitation / objectif
          {{ formatCash(GAMEPLAY_CONFIG.profitTargetUsd) }}) · Exploitation 20 % (Cu vendu / Cu
          extrait, pondéré par l'activité) · Sécurité 25 % (incidents pour 100 blocs extraits,
          pondéré par l'activité) · Environnement 20 % ((stériles + résidus d'usine) / t de Cu vendu
          : plein score à ≤ {{ GAMEPLAY_CONFIG.envIntensityFullTonnesPerTonneCu }} t/t, nul à ≥
          {{ GAMEPLAY_CONFIG.envIntensityZeroTonnesPerTonneCu }} t/t, pondéré par l'activité). La
          réhabilitation ({{ formatCash(GAMEPLAY_CONFIG.rehabilitationCostUsdPerTonneWaste) }}/t de
          stériles) est déduite du résultat net final sans faillite rétroactive.
        </p>
      </section>
    </main>

    <section v-if="store.hud.isEnded" class="card end-card" aria-label="Fin de partie">
      <h2>Fin de partie</h2>
      <p>
        {{
          store.state.endReason === 'bankrupt'
            ? 'Faillite : la trésorerie est devenue négative.'
            : `Campagne terminée au jour ${GAME_CONFIG.campaignDays}.`
        }}
      </p>
      <p class="end-score">
        Score de démonstration : <strong>{{ store.score.score }}/1000</strong>
      </p>
      <p class="muted">
        Économie {{ Math.round(store.score.economy * 100) }} % · Exploitation
        {{ Math.round(store.score.exploitation * 100) }} % · Sécurité
        {{ Math.round(store.score.safety * 100) }} % · Environnement
        {{ Math.round(store.score.environment * 100) }} % · Résultat net
        {{ formatCash(store.score.netResultUsd) }} · {{ store.operations.breakdownCount }}
        {{ store.operations.breakdownCount > 1 ? 'pannes' : 'panne' }}
      </p>
      <button class="btn primary" type="button" @click="onReset">Nouvelle partie</button>
    </section>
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
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0.75rem;
}
.hud-item {
  background: var(--color-panel);
  border: 1px solid var(--color-border);
  border-radius: 10px;
  padding: 0.8rem 1rem;
}
.hud-item.capped {
  border-color: rgb(201 139 74 / 60%);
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
  font-size: 1.05rem;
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
.btn.accent {
  background: rgb(106 168 121 / 16%);
  border-color: rgb(106 168 121 / 45%);
  color: #a9d8b6;
}
.btn.danger {
  color: #e7b0a8;
}
.tutorial-card {
  border-color: rgb(201 139 74 / 55%);
}
.tutorial-text {
  margin: 0 0 0.75rem;
  color: var(--color-text-soft);
  line-height: 1.45;
}
.tutorial-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.help-panel {
  background: var(--color-panel);
  border: 1px solid var(--color-border);
  border-radius: 14px;
  padding: 0.85rem 1rem;
}
.help-panel summary {
  cursor: pointer;
  color: var(--color-accent-soft);
  font-weight: 600;
}
.help-list {
  margin: 0.85rem 0 0;
  display: grid;
  gap: 0.55rem;
}
.help-list > div {
  padding-bottom: 0.55rem;
  border-bottom: 1px solid #22303a;
}
.help-list > div:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}
.help-list dt {
  color: var(--color-text);
  font-weight: 600;
  margin-bottom: 0.15rem;
}
.help-list dd {
  margin: 0;
  color: var(--color-text-soft);
  font-size: 0.86rem;
  line-height: 1.45;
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
  max-width: 720px;
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid #24303a;
}
.mine-canvas {
  width: 100%;
  height: 100%;
  display: block;
  cursor: pointer;
}
.mine-canvas:focus-visible {
  outline: 2px solid #5eead4;
  outline-offset: -2px;
}
.legend {
  display: flex;
  gap: 0.9rem;
  flex-wrap: wrap;
  margin-top: 0.7rem;
  font-size: 0.8rem;
  color: var(--color-text-soft);
}
.legend span {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}
.legend-note,
.cutoff-help {
  margin: 0.5rem 0 0;
  font-size: 0.78rem;
  line-height: 1.35;
}
.cutoff-group {
  flex-wrap: wrap;
}
.cutoff-label {
  color: var(--color-muted);
  font-size: 0.82rem;
}
.swatch {
  width: 12px;
  height: 12px;
  border-radius: 2px;
  display: inline-block;
}
.swatch.waste {
  background: #3d4147;
}
.swatch.low {
  background: #668d5e;
}
.swatch.medium {
  background: #b6a24b;
}
.swatch.high {
  background: #d4843b;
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
  text-align: right;
}
.note {
  margin: 1rem 0 0;
  color: var(--color-text-soft);
  font-size: 0.88rem;
  line-height: 1.5;
}
.end-card {
  border-color: rgb(201 139 74 / 50%);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: flex-start;
}
.end-card h2 {
  margin: 0;
}
.end-card p {
  margin: 0;
}
.end-score {
  font-size: 1.15rem;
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
@media (max-width: 1080px) {
  .hud {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .workspace {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .hud {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
