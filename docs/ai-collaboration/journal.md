# Journal de co-développement

Ce journal trace les sessions de travail avec l'agent IA : objectif, prompts clés, production de
l'IA, décisions humaines, erreurs détectées et leçons. Il est mis à jour à chaque session.

---

## Session 01 - 2026-12-02 - M0 : cadrage

### Objectif

Poser le modèle de domaine, le score, l'architecture et le socle du dépôt, sans écrire de logique
de jeu. Obtenir une validation humaine avant toute création de fichier.

### Prompts clés

1. **Brief initial** : rôle de binôme, sujet (serious game minier 2D), contraintes (Docker,
   framework JS exclusif, score, `AGENTS.md`, absence de traces d'autres harnais, rapport, dépôt
   propre), méthode par milestones, exigences de traçabilité.
2. **Question de cadrage** posée par l'IA : taille d'équipe, framework, type de mine, complexité,
   temps disponible.
3. **Consolidation** : l'IA propose une spécification M0 v1.0 et demande un GO explicite avec trois
   derniers arbitrages (minerai, Docker, couche fantaisiste).
4. **GO** : « GO - Cu-Au, Docker j'installe, fantaisie OFF ».

### Production de l'IA

- Proposition de modèle de domaine : modèle de blocs 2.5D, SGS, classification des ressources,
  contrainte de pente, rampe, match factor, usine par étages, sécurité, environnement, social.
- Système de score à 5 piliers et plafonds.
- Architecture en couches et arborescence.
- 5 questions de cadrage, puis spécification consolidée.
- Après GO : dépôt, documentation, ADR, milestones, socle Vue/Vite/TS, Docker, CI, journal.

### Décisions humaines

| Sujet      | Décision                                                      |
| ---------- | ------------------------------------------------------------- |
| Équipe     | binôme                                                        |
| Framework  | Vue 3 + Vite + TypeScript                                     |
| Mine       | ciel ouvert                                                   |
| Complexité | tycoon 45-90 min                                              |
| Temps      | 3-5 semaines, 10-15 h/semaine                                 |
| Minerai    | Cu-Au (porphyre)                                              |
| Docker     | installé par l'humain, validation du `compose up` à sa charge |
| Fantaisie  | désactivée par défaut, hors score                             |

### Ce que l'humain a accepté, corrigé ou rejeté

- Accepté : les recommandations de cadrage (Vue, ciel ouvert, tycoon) et le modèle proposé.
- Corrigé : rien de majeur à ce stade ; les trois arbitrages ont été tranchés en faveur des
  recommandations, avec Docker à la charge de l'humain.
- Rejeté : la couche fantaisiste dans le score officiel (elle reste optionnelle et hors score).

### Erreurs de l'IA détectées

1. **`baseUrl` dépréciée** : le premier `tsconfig.json` utilisait `baseUrl`, rejeté par TypeScript 6
   (`TS5101`). Corrigé en utilisant `paths` sans `baseUrl`, puis `typecheck` relancé avec succès.
2. **Versions non anticipées** : npm a installé TypeScript 6, ESLint 10, Vite 8 et Vitest 5, plus
   récents que les versions habituellement citées dans les tutoriels. La configuration a été
   validée par l'exécution réelle, pas par supposition.
3. **Docker non vérifiable localement** : l'IA a signalé l'absence de Docker au lieu de prétendre
   avoir testé le conteneur. Le build Docker reste à valider (humain + CI).

### Limites et points fragiles

- Le test M0 est volontairement minimal (contrat de version) : il valide le harnais, pas la
  simulation.
- Les paramètres de domaine sont des ordres de grandeur non sourcés ; le sourcing est planifié en
  M2.
- Le nom FILON est provisoire.

### Leçons apprises

- Vérifier la chaîne d'outils dès le premier jour plutôt que supposer des versions.
- Écrire la documentation avant le code force à expliciter les hypothèses et évite les décisions
  implicites.
- Un GO explicite avec trois arbitrages cibles est plus efficace qu'une longue liste de questions.

### Suivi

- Prochaine session : validation humaine de M0, puis PLAN de M1 (aucun code avant GO).

---

## Session 02 - 2026-12-02 - Clôture M0 et vérification Docker

### Objectif

Clore M0 après validation humaine : vérifier réellement le conteneur sur la machine de l'humain,
mettre à jour les preuves, créer le tag `v0.1` et préparer le PLAN de M1 sans écrire de code.

### Prompts clés

1. **Validation** : « Je valide M0, pas de correction particulière à apporter pour le moment. »
2. **Contexte Docker** : « Docker est également installé et opérationnel sur mon environnement. »
3. **Consigne de méthode** : créer le tag `v0.1`, préparer uniquement le plan de M1, attendre un
   accord explicite avant toute implémentation.

### Production de l'IA

- Recherche du CLI Docker hors du `PATH` (`%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin`).
- Démarrage de Docker Desktop, attente du moteur, contrôle des versions (Docker 29.10.1, Compose
  v5.8.1).
- `docker compose up --build -d` : build multi-étapes complet, image `filon:0.1.0`, conteneur
  `filon-web` en état `healthy`, port 8080 publié.
- Contrôle HTTP : `200`, `text/html`, UTF-8 valide, aucune erreur console après montage de
  l'application dans un navigateur réel.
- Mise à jour de `docs/milestones/M0.md` (critères, tableau de vérification, limites, revue),
  `AGENTS.md` (état courant) et de ce journal.
- Création du tag annoté `v0.1`.

### Décisions humaines

| Sujet         | Décision                                          |
| ------------- | ------------------------------------------------- |
| Validation M0 | acceptée sans correction                          |
| Docker        | installé et opérationnel chez l'humain            |
| Tag `v0.1`    | autorisé                                          |
| M1            | plan seulement, aucun code avant accord explicite |

### Ce que l'humain a accepté, corrigé ou rejeté

- Accepté : l'ensemble des livrables M0.
- Corrigé : rien.
- Rejeté : rien.

### Erreurs de l'IA détectées

1. **Docker déclaré absent à tort** : le CLI n'était pas dans le `PATH` et le démon était arrêté.
   L'IA a d'abord conclu à une absence d'installation. Correction : recherche dans les répertoires
   d'installation, lecture des journaux d'installation, démarrage de Docker Desktop, puis
   vérification réelle. Leçon : « absent du `PATH` » n'est pas « non installé ».
2. **Tag créé trop tôt (session précédente)** : un premier `v0.1` avait été posé avant la validation
   humaine, contrairement à la Definition of Done. Il a été supprimé puis recréé après validation.

### Limites et points fragiles

- La vérification du conteneur est faite sous Windows/Docker Desktop ; la CI reste la preuve Linux.
- Le test M0 reste un test de harnais, pas de simulation.
- Les paramètres de domaine restent des ordres de grandeur non sourcés.

### Leçons apprises

- Vérifier l'état réel d'un outil (installation, démon, `PATH`) avant de conclure.
- Un tag de clôture ne se pose qu'après validation humaine explicite.

### Suivi

- M1 : présenter le PLAN (objectif, périmètre, tests, risques, questions ouvertes), puis attendre le
  GO avant la moindre ligne de code.

## Session 03 - 2026-12-08 - M1 : implémentation

### Objectif

Implémenter le cœur technique M1 : RNG seedé, état pur, tick déterministe, commandes, sauvegarde
versionnée, sélecteurs, store Pinia, boucle rAF et HUD avec grille Canvas de debug.

### Prompts clés

1. **GO M1** : « Nous passons officiellement à M1. Je confirme mon GO pour le lancement de
   l'implémentation de M1, conformément au plan présenté et aux quatre décisions validées
   précédemment. »
2. **Consignes** : spéc figée, vérification Git, tests d'abord, un commit par incrément, vérifications
   complètes, Docker réel, autonomie sans validation intermédiaire.
3. **Limites** : pas de M2, pas de changement d'architecture, pas de tag de clôture, pas de
   validation M1 sans accord explicite.

### Production de l'IA

- Figeage de `docs/milestones/M1.md` avec les quatre décisions validées.
- Incrément 1 : `core/rng.ts`, `core/hash.ts`, `core/date.ts` et 15 tests.
- Incrément 2 : `config/constants.ts`, `state/game-state.ts`, `sim/`, `systems/pipeline.ts` et 5 tests.
- Incrément 3 : `state/commands.ts` (`ADVANCE_DAYS`), `state/selectors.ts` mémoïsés et 8 tests.
- Incrément 4 : `state/save.ts` versionné, refus de version inconnue, scénario de déterminisme et 9
  tests.
- Incrément 5 : store Pinia, boucle rAF plafonnée, HUD complet, export/import JSON et Canvas 48×48.
- Ajout de Pinia 3.0.4 : déclarée dans la stack imposée dès M1 (`AGENTS.md`), aucune autre
  dépendance ajoutée.
- Tous les fichiers M1 ont été formatés avec Prettier.

### Décisions humaines

| Sujet       | Décision                                       |
| ----------- | ---------------------------------------------- |
| GO M1       | accordé le 2026-12-08                          |
| Commande    | `ADVANCE_DAYS { days }` (option A)             |
| Persistance | `localStorage` + export/import JSON (option A) |
| Calendrier  | grégorien arithmétique entier (option A)       |
| RNG         | 32 bits contre-based maison (option A)         |

### Ce que l'humain a accepté, corrigé ou rejeté

- Accepté : le plan M1 et les quatre recommandations.
- Corrigé : rien.
- Rejeté : rien.

### Erreurs de l'IA détectées

1. **Import de pipeline invalide** : `systems/pipeline.ts` importait `./context` alors que le type
   est dans `../sim/context`. Détecté par `vue-tsc` (`TS2307` + `TS7006`), corrigé avant commit.
2. **Conflits de lock Git** : plusieurs `git commit` lancés en parallèle ont produit
   `.git/index.lock`. Les commits ont été rebases proprement en séquence avec `git reset --soft`
   puis un commit par incrément. Aucun fichier perdu.
3. **Message d'erreur de sauvegarde** : un test attendait `/invalid save/` pour un objet sans
   `schemaVersion`, le loader renvoyait « unsupported version ». Corrigé pour distinguer champ
   manquant et version inconnue.

### Limites et points fragiles

- Les systèmes `economySystem` et `eventsSystem` sont des no-op explicites, déclarés dans le
  pipeline pour M2+ ; aucune règle métier n'est simulée.
- Le tick est à pas fixe, piloté par `requestAnimationFrame` avec plafond de 4 ticks par frame ;
  un onglet arrière-plan peut donc rattraper moins vite.
- Les tests UI automatisés restent reportés à M5 ; la vérification M1 est faite dans le navigateur.
- Les paramètres restent des calibrations provisoires.

### Leçons apprises

- Lancer les commandes Git qui écrivent l'index **séquentiellement**.
- `vue-tsc` détecte des erreurs d'import que Vitest ne voit pas toujours.
- Écrire les tests avant l'implémentation a permis de fixer l'API (RNG doré, hash canonique) sans
  ambiguïté.

### Suivi

- Bilan M1 : commits, tests, fonctionnalités, problèmes et critères d'acceptation.
- Validation humaine attendue avant tag `v0.2`.

## Session 04 - 2026-12-08 - M1 : correctifs de robustesse post-audit

### Objectif

Appliquer les 4 corrections de robustesse demandées après l'audit lecture seule, sans élargir le périmètre M1.

### Corrections appliquées

1. **Sauvegarde (`src/engine/state/save.ts`)** : validation renforcée (nombres finis/entiers pour version/seed/tick, `cashUsd` fini, `companyName` non vide, cohérence `state.schemaVersion` avec la version supportée, métadonnées enveloppe cohérentes). L'état restauré est reconstruit à partir des champs validés.
2. **Stockage local (`src/ui/stores/game.ts`)** : `saveLocal()` et `loadLocal()` protégés par try/catch avec message d'erreur UI explicite (quota/accès stockage).
3. **Import fichier (`src/ui/App.vue`)** : lecture `file.text()` encadrée par try/catch/finally ; message explicite en cas d'échec, reset de l'input dans tous les cas.
4. **Sérialisation canonique** : `saveToJson()` utilise désormais la sérialisation canonique (même voie que `serializeSave()`), utilisée pour localStorage/export. Compatibilité lecture préservée (`JSON.parse` accepte le JSON canonique ; les sauvegardes JSON existantes restent lisibles).

### Tests

- `src/tests/unit/save.spec.ts` adapté : vérifie l'égalité `saveToJson`/`serializeSave`, refuse les valeurs numériques non finies/invalides et refuse l'incohérence de `state.schemaVersion`.
- Résultat ciblé : `save.spec.ts` 8/8 OK.
- Vérifications complètes : `npm run format`, `npm run lint`, `npm run typecheck`, `npm run test` (41/41), `npm run build` verts.

### Limites

- Pas de nouveau tag, pas de validation M1 déclarée, pas de démarrage M2.
- Les erreurs de stockage sont remontées en UI ; la politique de fallback (ex. mémoire seule) reste hors périmètre.

## Session 05 - 2026-12-08 - M1 : validation et clôture

### Objectif

Obtenir la validation humaine définitive de M1, puis clôturer le jalon (commit unique, tag annoté,
documentation), sans démarrer M2 ni élargir le périmètre fonctionnel.

### Prompts clés

1. **Revue ciblée du diff non commité** : robustesse de `parseSave()`, remontée des erreurs
   `localStorage`/import fichier, compatibilité des sauvegardes v1, pertinence des tests.
2. **Tests complémentaires demandés** : ancienne sauvegarde v1 non canonique, propriétés inconnues
   ignorées, types invalides (`schemaVersion`, `companyName`, `state`), refus explicite des seeds
   négatifs.
3. **Validation humaine définitive de M1** : autorisation de commiter, de créer `v0.2` et de mettre à
   jour la documentation ; M2 reste interdit sans nouvelle autorisation.

### Production de l'IA

- `engine/state/save.ts` : refus des seeds négatifs dans l'état et dans les métadonnées d'enveloppe.
- `tests/unit/save.spec.ts` : quatre tests ajoutés (compatibilité v1 non canonique, propriétés
  inconnues ignorées, types invalides, seeds négatifs) ; 12 tests de sauvegarde au total.
- Documentation de clôture : `docs/milestones/M1.md` (statut, critères cochés, section Clôture),
  `CHANGELOG.md` (`0.2.0`), `README.md`, `AGENTS.md` (état courant).
- Vérifications finales : format, lint, typecheck, tests (8 fichiers, 45 tests), build.

### Décisions humaines

- M1 validé définitivement ; les critères d'acceptation sont satisfaits.
- Commit de clôture et tag annoté `v0.2` autorisés.
- M2 nécessitera une autorisation explicite ultérieure.

### Limites

- Aucun test UI automatisé pour `localStorage` et l'import fichier ; vérification par lecture de code
  et essais navigateur.
- Les paramètres M1 restent des calibrations provisoires.
- Les systèmes `economySystem` et `eventsSystem` restent des no-op déclarés pour M2+.

## Session 06 - 2026-12-08 - M2-0 : cadrage documentaire

### Objectif

Préparer M2 sans écrire de code : figer les décisions structurantes, rédiger la spécification du
milestone et les ADR, mettre à jour le modèle de domaine et l'architecture. M2-1 reste interdit
jusqu'à une validation humaine explicite.

### Prompts clés

1. **Consolidation du cadrage** : distinguer l'indispensable du reporté, préciser la génération
   déterministe, la migration v1 → v2, les invariants physiques, les cibles de performance 64 x 64,
   les contrats M3/M4 et la charge de travail.
2. **GO M2-0** : validation de la grille 64 x 64, du cut-off technique CuEq, de la trésorerie
   inchangée, de la géologie non stockée, du krigeage 2D, de Dijkstra, du parc agrégé, des deux
   classes de stock, de l'UI minimale et de la migration non destructive. Le bilan de masse et la
   conservation du métal sont déclarés prioritaires.
3. **Livrables** : `M2.md`, ADR-0007/0008/0009, journal et références architecturales, sans code,
   sans commit ni tag.

### Production de l'IA

- `docs/milestones/M2.md` : objectif, périmètre indispensable/simplifié/reporté, modèle géologique,
  architecture moteur, état et sauvegarde v2, commandes et sélecteurs, invariants, performance,
  incréments et charge, critères d'acceptation, tests, risques, dépendances M3-M6.
- `docs/adr/0007-deterministic-geology.md` : vérité dérivée de `(seed, geologyVersion)`, SGS 2D,
  krigeage local, repli IDW, cut-off technique.
- `docs/adr/0008-save-v2-migration.md` : schéma v2, validation, migration pure v1 → v2, clé
  `filon.save.v2` avec fallback, migration non destructive.
- `docs/adr/0009-mine-planning-and-hauling.md` : extraction descendante, pente, rampe logique,
  Dijkstra mémoïsé, repli analytique, parc agrégé et match factor.
- `docs/adr/0003-block-model-and-logistics.md` : amendement M2-0 pour la grille 64 x 64.
- `docs/adr/0005-canvas-rendering.md` : contexte de grille mis à jour, sans changer le choix Canvas.
- `docs/domain-model.md` : géométrie 64 x 64, hypothèses H16-H20, cut-off technique, périmètre du
  pipeline M2, questions de stockage et de plan de tir mises à jour.
- `docs/architecture.md` : pipeline M2, déterminisme géologique, commandes, persistance v2,
  performances, arborescence cible et liens ADR.
- `README.md` : statut M2-0 en attente de validation.
- `AGENTS.md` : état courant mis à jour, sans modifier les règles de collaboration.

### Décisions humaines consignées

- Grille de jeu : 64 x 64 x 8, avec révision explicite de l'ADR-0003.
- Cut-off technique CuEq avec crédit Au fixe ; prix, ventes et revenus restent en M4.
- Coûts calculés en M2, `cashUsd` non modifié.
- Vérité géologique déterministe depuis `(seed, geologyVersion)`, non stockée.
- Estimation par krigeage simple local 2D par gradin, repli IDW contrôlé si nécessaire.
- Transport par Dijkstra sur rampe, avec cache par version d'extraction.
- Parc agrégé en M2 ; engins individuels en M3.
- Deux classes de stock en M2.
- UI fonctionnelle minimale ; UX finale en M5.
- Lecture v1/v2, écriture v2, migration non destructive.

### Vérifications

- Aucun code fonctionnel, aucun commit, aucun tag, aucun démarrage de M2-1.
- Documents relus pour cohérence avec M1 (`v0.2.0`) et avec les ADR existants.
- Vérifications exécutées malgré l'absence de changement exécutable : `format:check`, `lint`,
  `typecheck` + `build`, `test` (8 fichiers, 45 tests) verts. Le socle M1 reste intact.

### Limites et ambiguïtés restantes

- Les valeurs de calibration (crédit Au, cut-offs, seuils de classification, pente, variogramme,
  courbes de récupération) restent provisoires ; elles seront figées en M2-1/M2-3/M2-4.
- La valeur initiale de `geologyVersion` et la procédure de gel du générateur restent à décider.
- Le critère exact de repli IDW et le seuil de bascule du Dijkstra analytique restent à trancher
  après benchmark.
- Le périmètre précis de l'UI minimale M2 et le nommage des deux classes de stock restent ouverts.
- M2-0 attend la validation humaine avant M2-1 ; aucun engagement de date n'est pris.
