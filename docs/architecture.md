# Architecture - FILON

> Statut : validé en M0 (2026-12-02), **mis à jour en M2-0 (2026-12-08)** pour la grille 64 x 64,
> la sauvegarde v2 et le pipeline M2, **et complété le 2026-12-28** pour la tranche jouable 3 h
> (état réel implémenté, section 16). Les ADR associés sont dans `docs/adr/`.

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

Pipeline M2 (ordre fixe) :

```text
exploration -> plan -> drilling -> blasting -> loading -> hauling
            -> stockpile -> processing -> accounting -> clock
```

`clock` reste en dernière position. Les placeholders M1 `economySystem` et `eventsSystem` sont
remplacés par les systèmes M2. Les systèmes M3/M4 (personnel, maintenance, marché, sécurité,
environnement) restent hors pipeline tant qu'ils ne sont pas implémentés.

## 5. Déterminisme

- Aucun appel à `Math.random()` ni à `Date.now()` dans `engine/`.
- Un flux RNG par usage : `rng(seed, streamName, tick, index)`. Deux systèmes qui tirent des nombres
  ne se décalent pas mutuellement quand on en ajoute un.
- L'horloge est un compteur de ticks, pas le temps système.
- Test de référence : deux exécutions avec la même seed et les mêmes commandes produisent un état
  identique (hash canonique de l'état).
- Les sauvegardes portent `schemaVersion`, `engineVersion` et `geologyVersion`.
- La vérité géologique est une fonction pure de `(seed, geologyVersion)` : elle n'est pas sauvegardée
  et est régénérée à l'identique au chargement (ADR-0007).
- Les estimations sont dérivées des forages et de la vérité, mémoïsées, jamais sérialisées.

## 6. État, commandes, sélecteurs

- `GameState` est un objet sérialisable en JSON (les grilles sont converties en tableaux à la
  sauvegarde).
- Les commandes sont une union discriminée :

```ts
type Command =
  | { type: 'SET_CUTOFF'; cuEqPct: number }
  | { type: 'SET_STOCKPILE_CUTOFF'; cuEqPct: number }
  | { type: 'DRILL_HOLE'; x: number; y: number; depthBenches: number }
  | { type: 'QUEUE_BLOCK'; x: number; y: number }
  | { type: 'QUEUE_AREA'; x0: number; y0: number; x1: number; y1: number }
  | { type: 'CLEAR_QUEUE' }
  | { type: 'SET_FLEET'; shovels: number; trucks: number }
  | { type: 'SET_PLANT_SETTINGS'; grindP80Mm: number }
  | { type: 'ADVANCE_DAYS'; days: number };
```

- `applyCommand(state, command)` valide puis retourne un nouvel état.
- Les sélecteurs (`selectCash`, `selectNpv`, `selectSafety`, `selectViewport`...) sont mémoïsés par
  tick pour éviter les recalculs dans l'UI.

## 7. Rendu

- Canvas 2D, une seule surface, couches dessinées dans l'ordre : fond, relief/gradins, rampes,
  verses, engins, overlays (poussière, eau), sélection.
- La grille fait 64 x 64 cellules (48 x 48 en M0, révisée en M2-0) : le rendu par cellule reste
  simple, pas besoin de WebGL.
- L'UI Vue entoure le canvas (HUD, panneaux) ; aucun composant Vue par cellule.
- Boucle de rendu `requestAnimationFrame` ; la simulation avance par ticks, le rendu interpole.

## 8. Persistance

- Sauvegarde locale (`localStorage` ou IndexedDB selon la taille en M1).
- M2 : format v2 `{ schemaVersion, engineVersion, geologyVersion, seed, tick, state }`, DTO
  explicite séparé de l'état runtime.
- Lecture v2 puis fallback v1 ; écriture toujours en v2 ; migration en mémoire et **non
  destructive** (la clé `filon.save.v1` n'est pas supprimée). Voir ADR-0008.
- Une sauvegarde inconnue est refusée avec un message clair ; une v1 invalide est rejetée avant
  migration.
- Aucune vérité géologique ni estimation dérivée n'est sérialisée.
- Pas de compte, pas de serveur, pas de donnée personnelle.

## 9. Performance

| Cible                              | Budget                               |
| ---------------------------------- | ------------------------------------ |
| Tick de simulation                 | médiane < 2 ms, p95 < 5 ms           |
| Génération du gisement 64 x 64 x 8 | médiane ≤ 800 ms                     |
| Dijkstra complet 64 x 64           | médiane ≤ 30 ms, p95 ≤ 60 ms         |
| Scénario 365 ticks                 | ≤ 3 s moteur, hors génération        |
| Sauvegarde v2                      | ≤ 512 Ko, sérialisation ≤ 50 ms      |
| Rendu                              | 60 fps                               |
| Taille du bundle initial           | < 300 kB gzip (hors assets)          |
| Mémoire                            | < 150 Mo (moteur + gisement ≤ 64 Mo) |

Les grilles utilisent des `TypedArray` en mémoire et sont converties à la sauvegarde. Le détail des
cibles et la méthode de mesure figurent dans `docs/milestones/M2.md`.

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
    core/        rng.ts, hash.ts, date.ts, version.ts, grid.ts, geostat.ts
    domain/      geology.ts, mine.ts, plant.ts, equipment.ts, personnel.ts, market.ts
    systems/     exploration.ts, plan.ts, drilling.ts, blasting.ts, loading.ts,
                 hauling.ts, stockpile.ts, processing.ts, accounting.ts, pipeline.ts
                 (M3+ : maintenance.ts, safety.ts, environment.ts, market.ts, scoring.ts)
    state/       game-state.ts, serialization.ts, commands.ts, selectors.ts, save.ts
    config/      constants.ts, balance/geology.ts, balance/mining.ts, balance/plant.ts
    sim/         tick.ts, context.ts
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
- [ADR-0007](adr/0007-deterministic-geology.md) - géologie déterministe et estimation
- [ADR-0008](adr/0008-save-v2-migration.md) - sauvegarde v2 et migration depuis v1
- [ADR-0009](adr/0009-mine-planning-and-hauling.md) - planification, pente et transport
- [ADR-0010](adr/0010-tranche-jouable-3h.md) - tranche verticale jouable en 3 h (écarts assumés)

L'ADR-0003 est amendé en M2-0 pour la grille 64 x 64.

## 15. Risques techniques

| Risque                       | Mitigation                                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| Dérive du déterminisme       | RNG par flux dès M1, test de hash d'état                                              |
| Géologie non reproductible   | vérité dérivée de `(seed, geologyVersion)`, hash du gisement, tests inter-navigateurs |
| Lenteur de la génération     | SGS 2D par gradin, voisinage local, `TypedArray`, cache, repli IDW documenté          |
| Sauvegarde v2 trop lourde    | DTO compact, aucune vérité ni estimation sérialisée                                   |
| Migration v1 fragile         | fixture réelle, rejet avant migration, fallback de clé, test à tick avancé            |
| Lenteur du tick              | profilage des M2, grilles en TypedArray                                               |
| Équilibrage impossible       | scénarios de calibration, paramètres externalisés                                     |
| Scope creep                  | hors-périmètre explicite par milestone                                                |
| Divergence Docker local / CI | même image épinglée, build vérifié en CI (Linux) et en local                          |

## 16. Tranche jouable 3 h - état implémenté (décembre 2026)

Les sections 1 à 15 décrivent la cible M2+. La tranche livrée (ADR-0010, étendue par l'ADR-0011)
respecte les mêmes règles de dépendance (`ui -> engine`, moteur TS pur, fonctions pures, RNG seedé)
avec un périmètre réduit :

```text
UI (Vue/Pinia)
  App.vue  -->  stores/game.ts  -->  engine/state/commands.ts  -->  applyTick / systems/pipeline.ts
       ^            |                        |
       |            v                        v
       +--  render/mine-map.ts  <--  state/selectors.ts  <--  state/game-state.ts
            (Canvas 2D + hit-test)
```

- **Moteur** (`src/engine/`) :
  - `config/constants.ts` : campagne 120 j, trésorerie 8 M USD, schéma 5 ;
    `config/gameplay.ts` : calibration provisoire de la tranche (cut-off, sécurité, réhabilitation et
    score à 4 composantes, unités et hypothèses en commentaires).
  - `domain/deposit.ts` : teneur pure `(seed, x, y, bench)` par flux `geology-macro` et
    `geology-detail` ; `getSurfaceBlock` renvoie le gradin supérieur restant d'une colonne et
    `isOreGrade` route le bloc selon le seuil de coupure courant.
  - `domain/market.ts` : prix Cu par période de 30 j via flux `market`, `quoteConcentrateSale`.
  - `domain/closure.ts` : coût de réhabilitation `4 USD/t` de stériles et vue de fermeture
    (`computeRehabilitationCostUsd`, `selectClosure`) ; déduit du résultat net final sans faillite
    rétroactive.
  - `domain/safety.ts` : `SAFETY_BUDGET_OPTIONS` (0 / 15 000 / 35 000 USD/j, réduction 0 / 40 / 70 %)
    et `computeIncidentProbability(blocs extraits du jour, niveau)` (max 4 %/j).
  - `domain/scoring.ts` : `computeScore`, score de démonstration non officiel à 4 composantes
    (section 11 de `docs/scoring.md`) : activité, économie, exploitation, sécurité, environnement.
  - `state/game-state.ts` : `GameState` sérialisable, dont `extractedByColumn` (144 entiers),
    `blocksExtractedToday`, `cutoffGradePct`, `wasteTonnes`, `tailingsTonnes`, `incidentCount` et
    `safetyBudgetLevel` ; `endIfBankrupt` appliqué après chaque sortie de trésorerie.
  - `state/commands.ts` : `ADVANCE_DAYS`, `EXTRACT_BLOCK` (limite 3 blocs/j → code
    `EXTRACTION_LIMIT_REACHED`), `SELL_CONCENTRATE`, `SET_CUTOFF` (0,10–0,60 % par pas de 0,05,
    code `INVALID_CUTOFF`) et `SET_SAFETY_BUDGET` (niveau 0/1/2, code `INVALID_SAFETY_BUDGET`) ;
    retour `CommandResult` discriminé, jamais de mutation de l'entrée.
  - `systems/incidents.ts` : pannes d'usine seedées (3 %/j, 2 j, 300 000 USD).
  - `systems/safety.ts` : coût quotidien de prévention, tirage Bernoulli seedé sur le flux `safety`
    et coût d'incident (200 000 USD).
  - `systems/operations.ts` : traitement automatique, accumulation des résidus, frais fixes et
    faillite immédiate.
  - `systems/pipeline.ts` : `incidents → safety → operations → clock`, `clock` remet
    `blocksExtractedToday` à 0 et déclenche `campaign_complete` au jour 120.
  - `state/selectors.ts` : `selectHud`, `selectMineGrid`, `selectOperations`, mémoïsés par
    référence d'état (`WeakMap`), enrichis (cut-off, stériles/résidus, sécurité, risque).
  - `state/save.ts` : validation stricte du schéma 5, chaîne de migrations non destructives
    `v1 → v2 → v3 → v4 → v5` (ADR-0008 et ADR-0011), refus des versions inconnues ; les grandeurs
    absentes des anciennes sauvegardes (`cutoffGradePct`, stériles, résidus, incidents, prévention)
    reçoivent une valeur par défaut documentée (`0,30 %` ou `0`).
- **UI** (`src/ui/`) :
  - `stores/game.ts` : `STORAGE_KEY = 'filon.save.v2'`, fallback de lecture `filon.save.v1`,
    traduction française des codes d'erreur, actions de commande (dont cutoff et prévention) et
    sauvegarde locale/JSON.
  - `render/mine-map.ts` : remplace `debug-grid.ts` (supprimé) ; dessine la grille 12 × 12 colorée
    par classe de teneur avec la valeur % et le gradin, et retourne la géométrie de hit-test au
    clic (`cellFromPointer`). Hors réactivité Vue.
  - `App.vue` : HUD avec `Extraction aujourd'hui : n/3 blocs`, contrôles (pause, vitesses, +7 j,
    vente, seuil de coupure, prévention sécurité, sauvegarde/chargement, import/export, reset),
    légende, panneau d'exploitation (stériles/résidus, réhabilitation, profit net, intensité,
    incidents) et score de démonstration avec total, 4 composantes, indicateurs et explications
    courtes, écran de fin détaillé.
  - `composables/useGameLoop.ts` : boucle `requestAnimationFrame` inchangée depuis M1.
- **Tests** (96 au total) : unitaires par système et domaine (`scoring`, `closure`, `safety`),
  validation de sauvegarde et migrations v1 → v5, déterminisme sur script mixte, scénarios
  `prudent`/`naive`/`idle` dans `src/tests/scenarios/playable-scenario.spec.ts` (séparation seed 42
  `176 ≥ 150`, seed 7 `98` pour un critère demandé de `100` documenté comme manqué de 2 points, et
  vérification qu'un seuil à `0,10 %` sans sélection ne maximise pas l'environnement).
- **Vérifié** : `npm run format:check`, `npm run lint`, `npm run test`, `npm run build` verts ;
  smoke test manuel du build de production (clics sur la carte, limite 3 blocs/j, +7 jours, vente,
  panne) sans erreur console.
