# Architecture - FILON

> Statut : validé en M0 (2026-12-02). Les ADR associés sont dans `docs/adr/`.

## 1. Vue d'ensemble

```text
+---------------------------------------------------------------+
|                        Navigateur                             |
|                                                               |
|  +---------------------+        +--------------------------+  |
|  |  UI Vue 3           |        |  Rendu Canvas 2D         |  |
|  |  HUD, panneaux,     |        |  terrain, gradins,       |  |
|  |  formulaires        |        |  pistes, engins          |  |
|  +----------+----------+        +------------+-------------+  |
|             | commandes                      ^ sélecteurs    |
|             v                                |                |
|  +----------------------------------------------------------+ |
|  |              Moteur de simulation (TS pur)                | |
|  |  état -> systèmes -> nouvel état (fonctions pures)        | |
|  |  RNG seedé, config, sélecteurs, scoring                   | |
|  +----------------------------------------------------------+ |
+---------------------------------------------------------------+
                                |
                    fichiers statiques (nginx)
```

Aucun serveur applicatif : le build Vite est servi par nginx dans un conteneur.

## 2. Règles de dépendance

```text
ui  --->  engine
ui  --->  render (canvas)  --->  selecteurs engine (lecture seule)
engine  -X->  ui
engine  -X->  DOM, window, Date.now, Math.random
```

- Un système ne connaît que `domain`, `core` et `config`.
- Aucun import circulaire n'est toléré.
- Le rendu Canvas lit un **view model** dérivé de l'état, il ne modifie jamais l'état.

## 3. Couches

| Couche  | Dossier               | Responsabilité                                                      |
| ------- | --------------------- | ------------------------------------------------------------------- |
| Core    | `src/engine/core/`    | RNG, ids, maths, types utilitaires                                  |
| Domain  | `src/engine/domain/`  | Types et invariants : gisement, engins, personnel, usine, marché    |
| Systems | `src/engine/systems/` | Un système par étape du tick (extraction, transport, traitement...) |
| State   | `src/engine/state/`   | `GameState`, commandes, sélecteurs, sauvegarde                      |
| Config  | `src/engine/config/`  | Paramètres de calibration, unités, documentation                    |
| UI      | `src/ui/`             | Composants Vue, stores Pinia, navigation                            |
| Render  | `src/ui/render/`      | Rendu Canvas 2D, caméra, couches                                    |
| Tests   | `src/tests/`          | Unitaires, scénarios, déterminisme                                  |

## 4. Boucle de tick

Le pipeline est fixe (voir `docs/domain-model.md`, section 7). Chaque étape est une fonction :

```ts
type System = (state: GameState, context: TickContext) => GameState;
```

`TickContext` contient le tick courant, les flux RNG et les paramètres de config. L'ordre est
déclaré une seule fois dans `systems/pipeline.ts` (M1) et testé.

## 5. Déterminisme

- Aucun appel à `Math.random()` ni à `Date.now()` dans `engine/`.
- Un flux RNG par usage : `rng(seed, streamName, tick, index)`. Deux systèmes qui tirent des nombres
  ne se décalent pas mutuellement quand on en ajoute un.
- L'horloge est un compteur de ticks, pas le temps système.
- Test de référence : deux exécutions avec la même seed et les mêmes commandes produisent un état
  identique (hash canonique de l'état).
- Les sauvegardes portent `schemaVersion` et `seed`.

## 6. État, commandes, sélecteurs

- `GameState` est un objet sérialisable en JSON (les grilles sont converties en tableaux à la
  sauvegarde).
- Les commandes sont une union discriminée :

```ts
type Command =
  | { type: 'SET_CUTOFF'; value: number }
  | { type: 'ASSIGN_EQUIPMENT'; equipmentId: string; blockId: string }
  | { type: 'SELL_CONCENTRATE'; tons: number }
  | { type: 'SCHEDULE_MAINTENANCE'; equipmentId: string };
```

- `applyCommand(state, command)` valide puis retourne un nouvel état.
- Les sélecteurs (`selectCash`, `selectNpv`, `selectSafety`, `selectViewport`...) sont mémoïsés par
  tick pour éviter les recalculs dans l'UI.

## 7. Rendu

- Canvas 2D, une seule surface, couches dessinées dans l'ordre : fond, relief/gradins, rampes,
  verses, engins, overlays (poussière, eau), sélection.
- La grille fait 48 x 48 cellules : le rendu par cellule est trivial, pas besoin de WebGL.
- L'UI Vue entoure le canvas (HUD, panneaux) ; aucun composant Vue par cellule.
- Boucle de rendu `requestAnimationFrame` ; la simulation avance par ticks, le rendu interpole.

## 8. Persistance

- Sauvegarde locale (`localStorage` ou IndexedDB selon la taille en M1).
- Format : `{ schemaVersion, seed, tick, state }`.
- Migration explicite par version ; une sauvegarde inconnue est refusée avec un message clair.
- Pas de compte, pas de serveur, pas de donnée personnelle.

## 9. Performance

| Cible                    | Budget                      |
| ------------------------ | --------------------------- |
| Tick de simulation       | < 5 ms                      |
| Rendu                    | 60 fps                      |
| Taille du bundle initial | < 300 kB gzip (hors assets) |
| Mémoire                  | < 150 Mo                    |

Les grilles utilisent des `TypedArray` en mémoire et sont converties à la sauvegarde.

## 10. Tests

| Niveau       | Contenu                                        | Outil          |
| ------------ | ---------------------------------------------- | -------------- |
| Unitaire     | systèmes, formules, RNG, score                 | Vitest         |
| Scénario     | parties complètes à seed fixe, bornes de score | Vitest         |
| Déterminisme | hash d'état identique sur deux runs            | Vitest         |
| UI           | montage des composants critiques (M5)          | Vitest + jsdom |

La CI exécute lint, typecheck, tests et build à chaque push.

## 11. Build et déploiement

```text
Dockerfile
  stage build    node:24-alpine   npm ci && npm run build
  stage runtime  nginx:1.27-alpine  copie dist/ + nginx.conf
```

- `docker compose up --build` expose <http://localhost:8080>.
- `nginx.conf` : fallback SPA, cache long pour les assets hashés, endpoint `/healthz`.
- Pas de secret, pas de variable d'environnement obligatoire.

## 12. CI

`.github/workflows/ci.yml` :

1. `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm run test`
5. `npm run build`
6. `docker build`

## 13. Arborescence cible

```text
src/
  engine/
    core/        rng.ts, ids.ts, math.ts
    domain/      deposit.ts, equipment.ts, personnel.ts, plant.ts, market.ts
    systems/     extraction.ts, hauling.ts, processing.ts, maintenance.ts,
                 safety.ts, environment.ts, market.ts, scoring.ts, pipeline.ts
    state/       game-state.ts, commands.ts, selectors.ts, save.ts
    config/      constants.ts, balance/*.json
    index.ts
  ui/
    App.vue
    components/  Hud.vue, Panel.vue, ...
    views/       MineView.vue, DashboardView.vue, EndView.vue
    stores/      game.ts
    render/      renderer.ts, layers/*.ts
    styles/      main.css
  tests/
    unit/
    scenarios/
```

## 14. Décisions liées

- [ADR-0001](adr/0001-frontend-stack.md) - Vue 3 + Vite + TypeScript
- [ADR-0002](adr/0002-client-side-simulation.md) - simulation client-only, pas de backend
- [ADR-0003](adr/0003-block-model-and-logistics.md) - modèle 2.5D et logistique analytique
- [ADR-0004](adr/0004-deterministic-simulation.md) - déterminisme et RNG par flux
- [ADR-0005](adr/0005-canvas-rendering.md) - rendu Canvas 2D
- [ADR-0006](adr/0006-multi-criteria-scoring.md) - score multicritère

## 15. Risques techniques

| Risque                       | Mitigation                                                   |
| ---------------------------- | ------------------------------------------------------------ |
| Dérive du déterminisme       | RNG par flux dès M1, test de hash d'état                     |
| Lenteur du tick              | profilage des M2, grilles en TypedArray                      |
| Équilibrage impossible       | scénarios de calibration, paramètres externalisés            |
| Scope creep                  | hors-périmètre explicite par milestone                       |
| Divergence Docker local / CI | même image épinglée, build vérifié en CI (Linux) et en local |
