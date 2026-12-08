# Changelog

Toutes les évolutions notables de FILON sont documentées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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
