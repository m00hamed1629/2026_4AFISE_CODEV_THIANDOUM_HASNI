# Changelog

Toutes les évolutions notables de FILON sont documentées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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
