<script setup lang="ts">
import { ENGINE_VERSION, SCHEMA_VERSION } from '@/engine/core/version';

type MilestoneState = 'done' | 'current' | 'planned';

interface Milestone {
  id: string;
  label: string;
  state: MilestoneState;
}

const milestones: Milestone[] = [
  { id: 'M0', label: 'Cadrage, docs, socle Docker', state: 'current' },
  { id: 'M1', label: 'Boucle de temps et état déterministe', state: 'planned' },
  { id: 'M2', label: 'Gisement, extraction, traitement', state: 'planned' },
  { id: 'M3', label: 'Personnel, engins, maintenance', state: 'planned' },
  { id: 'M4', label: 'Économie, marché, score', state: 'planned' },
  { id: 'M5', label: 'Interactions, UI/UX, équilibrage', state: 'planned' },
  { id: 'M6', label: 'Tests, rapport, vidéo', state: 'planned' },
];

const foundation = [
  'Vue 3 + Vite + TypeScript strict',
  'Moteur de simulation isolé de la vue',
  'Build Docker multi-étapes + nginx',
  'CI GitHub Actions : lint, types, tests, build',
  'Documentation de domaine et ADR versionnées',
];
</script>

<template>
  <div class="page">
    <header class="hero">
      <div class="brand">
        <svg class="logo" viewBox="0 0 64 64" role="img" aria-label="Logo FILON">
          <rect width="64" height="64" rx="12" fill="#1b232b" />
          <path d="M8 20h48L44 30H20L8 20Z" fill="#c98b4a" opacity="0.55" />
          <path d="M20 30h24L36 40H28l-8-10Z" fill="#e0a458" opacity="0.8" />
          <path d="M28 40h8l-4 8-4-8Z" fill="#f3c98b" />
          <path d="M8 56h48" stroke="#3d4a55" stroke-width="2" stroke-linecap="round" />
        </svg>
        <div>
          <p class="eyebrow">Serious game - ENSIM 4A FISE</p>
          <h1>FILON</h1>
        </div>
      </div>
      <p class="tagline">
        Simulateur de gestion d'une exploitation minière à ciel ouvert. Un choix, une conséquence,
        un passif.
      </p>
      <span class="badge">Milestone 0 - Cadrage</span>
    </header>

    <main class="grid">
      <section class="card">
        <h2>Socle technique</h2>
        <p class="muted">
          L'application sert de page de vérification pour le pipeline M0. Le moteur de simulation
          démarre à M1.
        </p>
        <ul class="checklist">
          <li v-for="item in foundation" :key="item">
            <span class="dot" aria-hidden="true"></span>{{ item }}
          </li>
        </ul>
      </section>

      <section class="card">
        <h2>Feuille de route</h2>
        <ol class="milestones">
          <li v-for="milestone in milestones" :key="milestone.id" :class="milestone.state">
            <span class="ms-id">{{ milestone.id }}</span>
            <span class="ms-label">{{ milestone.label }}</span>
            <span class="ms-state">{{
              milestone.state === 'done'
                ? 'terminé'
                : milestone.state === 'current'
                  ? 'en cours'
                  : 'prévue'
            }}</span>
          </li>
        </ol>
      </section>
    </main>

    <footer class="footer">
      <span>Moteur v{{ ENGINE_VERSION }} - schéma de sauvegarde v{{ SCHEMA_VERSION }}</span>
      <span>Documentation : <code>docs/</code></span>
    </footer>
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  gap: 2rem;
  padding: 3rem clamp(1.25rem, 5vw, 5rem) 2rem;
  max-width: 1100px;
  margin: 0 auto;
}

.hero {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.brand {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.logo {
  width: 64px;
  height: 64px;
  flex: none;
}

.eyebrow {
  margin: 0;
  font-size: 0.75rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--color-muted);
}

h1 {
  margin: 0;
  font-size: clamp(2.4rem, 6vw, 3.4rem);
  letter-spacing: 0.08em;
  color: var(--color-accent);
}

.tagline {
  margin: 0;
  max-width: 60ch;
  color: var(--color-text-soft);
  font-size: 1.05rem;
}

.badge {
  align-self: flex-start;
  padding: 0.35rem 0.8rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  font-size: 0.8rem;
  color: var(--color-accent-soft);
  background: var(--color-panel);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}

.card {
  background: var(--color-panel);
  border: 1px solid var(--color-border);
  border-radius: 14px;
  padding: 1.5rem;
}

.card h2 {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
  letter-spacing: 0.02em;
}

.muted {
  margin: 0 0 1.25rem;
  color: var(--color-muted);
  font-size: 0.92rem;
  line-height: 1.5;
}

.checklist {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.65rem;
}

.checklist li {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.95rem;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-success);
  flex: none;
  box-shadow: 0 0 0 3px rgb(106 168 121 / 18%);
}

.milestones {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.4rem;
}

.milestones li {
  display: grid;
  grid-template-columns: 3rem 1fr auto;
  align-items: baseline;
  gap: 0.5rem;
  padding: 0.45rem 0.6rem;
  border-radius: 8px;
  font-size: 0.9rem;
}

.milestones li.current {
  background: rgb(201 139 74 / 12%);
  border: 1px solid rgb(201 139 74 / 35%);
}

.ms-id {
  font-family: var(--font-mono);
  color: var(--color-accent);
}

.ms-state {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-muted);
}

.milestones li.current .ms-state {
  color: var(--color-accent-soft);
}

.footer {
  margin-top: auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: 0.8rem;
}

code {
  font-family: var(--font-mono);
  color: var(--color-accent-soft);
}
</style>
