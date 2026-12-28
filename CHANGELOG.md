# Changelog

Toutes les évolutions notables de FILON sont documentées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Tranche jouable 3 h (ADR-0010, `docs/milestones/M2-tranche-jouable.md`) :
  - gisement déterministe 12 × 12 × 3 coloré par teneur Cu et gradin supérieur visible ;
  - commandes `EXTRACT_BLOCK` (limite 3 blocs/jour, code `EXTRACTION_LIMIT_REACHED`),
    `SELL_CONCENTRATE` et `ADVANCE_DAYS` ;
  - transport/extraction forfaitaires, stock unique, usine 20 000 t/j, prix Cu périodique,
    pannes seedées, frais fixes, fin à 120 jours ou faillite immédiate ;
  - score de démonstration non officiel (Econ 70 % sur objectif 40 M USD, Op 30 %) ;
  - sélecteurs HUD/carte/opérations, carte Canvas cliquable, légende, écran de fin ;
  - 29 tests nouveaux/adaptés (74 au total), dont scénarios `golden`/`naive`/`idle`.

### Changed

- Schéma de sauvegarde 2 (`STORAGE_KEY = 'filon.save.v2'`) : migration non destructive v1 → v2
  conservée (ADR-0008), `engineVersion = 0.3.0`, `geologyVersion = 1`, campagne 120 jours,
  trésorerie initiale 8 M USD.
- Remplacement du rendu Canvas de debug 48 × 48 (`debug-grid.ts`, supprimé) par `mine-map.ts`.

### Fixed

- Messages d'erreur de commande traduits en français dans l'interface et accord « panne / pannes ».

## [0.2.0] - 2026-12-08

### Added

- M1 : RNG seedé par flux, hash canonique, calendrier grégorien déterministe.
- M1 : état minimal, tick pur, pipeline de systèmes, commande `ADVANCE_DAYS`, sélecteurs mémoïsés.
- M1 : sauvegarde versionnée avec export/import JSON et refus des versions inconnues.
- M1 : HUD avec pause/vitesse/avance rapide, persistance locale et grille Canvas 48×48.
- M1 : 43 nouveaux tests (45 au total) dont un scénario de déterminisme sur 1 000 ticks.
- M1 : Pinia 3.0.4 (état UI, imposé par `AGENTS.md` à partir de M1).

### Changed

- M1 : validation de sauvegarde renforcée (types, finitude des nombres, cohérence de version,
  seeds négatifs refusés) et état restauré reconstruit à partir des champs validés.
- M1 : sérialisation canonique unifiée pour l'export et `localStorage` ; les sauvegardes v1
  existantes restent lisibles.

### Fixed

- M1 : erreurs `localStorage` et de lecture d'un fichier importé remontées explicitement dans
  l'interface, sans crash.

## [0.1.0] - 2026-12-02

### Added

- Cadrage M0 : modèle de domaine, système de score, architecture et arborescence.
- Documentation : `domain-model.md`, `scoring.md`, `architecture.md`.
- Six ADR fondateurs (stack, simulation client, modèle de bloc, déterminisme, rendu, score).
- Spécifications des milestones M0 à M6.
- Journal de co-développement et gabarits de prompts.
- `AGENTS.md` : contrat de collaboration et Definition of Done.
- Socle Vue 3 + Vite + TypeScript strict avec page de vérification M0.
- Build Docker multi-étapes (Node + nginx), `docker-compose.yml`, healthcheck.
- CI GitHub Actions : lint, typecheck, tests, build, image Docker.
- Premier test unitaire du contrat de version du moteur.
