# FILON

> Serious game de simulation et de gestion d'une exploitation minière à ciel ouvert.
> Projet universitaire ENSIM 4A FISE - binôme.

**Statut : M1 terminé et validé (`v0.2`) ; M2-0 en attente de validation humaine ; tranche
verticale jouable 3 h étendue (cut-off, stériles/résidus/réhabilitation, sécurité, score de
démonstration à 4 composantes, redevance de 3 % sur les ventes, carte terrain explorable et
panneau d'aide repliable) ; M3, M4, M5 et M6 partiels ; aucun tag au-delà de `v0.2`.** On peut
jouer une partie complète de 120 jours : carte terrain avec fosse 12 × 12, mineur déplaçable aux
flèches et interaction Entrée, extraction au clic limitée à 3 blocs/jour, seuil de coupure
réglable, traitement, vente avec payabilité/TC/redevance, pannes, maintenance préventive d'usine,
prévention sécurité, fin de partie et score de démonstration à 4 composantes. Les écarts assumés
par rapport à la cible M2+ sont documentés dans
[`docs/adr/0010-tranche-jouable-3h.md`](docs/adr/0010-tranche-jouable-3h.md),
[`docs/adr/0011-demo-score-four-components.md`](docs/adr/0011-demo-score-four-components.md) et
[`docs/adr/0012-preventive-maintenance.md`](docs/adr/0012-preventive-maintenance.md)
(statuts détaillés dans `docs/milestones/M3.md` à `M6.md`).

## Le jeu

Le joueur dirige une mine de cuivre-or pendant six ans. Il choisit où forer, quoi extraire, comment
dimensionner son parc d'engins, quand investir, à qui vendre, et surtout **quel arbitrage il accepte
entre rentabilité, sécurité, environnement et acceptabilité sociale**.

Le score final est multicritère (économie, sécurité, environnement, productivité, réhabilitation) et
les mauvaises décisions laissent un passif : accidents, permis retiré, digue à résidus instable,
site non réhabilité.

## Démarrage rapide (Docker)

Prérequis : Docker Desktop (ou Docker Engine + Compose).

```bash
docker compose up --build
```

Ouvrir <http://localhost:8080>.

## Développement local

Prérequis : Node.js >= 22.12.

```bash
npm ci
npm run dev        # http://localhost:5173
```

## Qualité

```bash
npm run lint       # ESLint
npm run typecheck  # vue-tsc + tsc
npm run test       # Vitest
npm run build      # build de production
npm run format     # Prettier
```

La CI GitHub Actions exécute lint, typecheck, tests, build et un build Docker à chaque push sur
`main` et à chaque pull request.

## Architecture en une phrase

Un moteur TypeScript pur et déterministe (`src/engine/`) calcule l'état du jeu ; Vue 3 affiche cet
état et envoie des commandes ; un rendu Canvas 2D dessine la mine. Aucun backend : la simulation
tourne dans le navigateur, le conteneur ne sert que des fichiers statiques.

## Documentation

- [`docs/domain-model.md`](docs/domain-model.md) - entités, processus, hypothèses, paramètres
- [`docs/scoring.md`](docs/scoring.md) - score multicritère et fins de partie
- [`docs/architecture.md`](docs/architecture.md) - couches, flux, déterminisme, déploiement
- [`docs/adr/`](docs/adr/) - décisions d'architecture
- [`docs/milestones/`](docs/milestones/) - spécifications par milestone
- [`docs/ai-collaboration/journal.md`](docs/ai-collaboration/journal.md) - trace du co-développement

## Structure

```text
src/
  engine/       moteur de simulation pur (TypeScript, sans Vue)
  ui/           application Vue 3 (composants, styles, rendu)
  tests/        tests unitaires et scénarios
docs/           documentation de conception et de collaboration
.github/        CI
```

## Feuille de route

| Tag  | Milestone                                         |
| ---- | ------------------------------------------------- |
| v0.1 | M0 - cadrage, documentation, socle Docker         |
| v0.2 | M1 - boucle de temps, état, RNG seedé, sauvegarde |
| v0.3 | M2 - gisement, extraction, transport, traitement  |
| v0.4 | M3 - personnel, engins, maintenance, aléas        |
| v0.5 | M4 - économie, marché, score, fins de partie      |
| v0.6 | M5 - interactions, UI/UX, équilibrage, tutoriel   |
| v1.0 | M6 - finalisation, tests, rapport, vidéo          |

## Captures

Les pages M0 et M1 ont été vérifiées dans un navigateur via le conteneur
(`docker compose up --build`, <http://localhost:8080>) : HTTP 200, application montée, aucune erreur
console. La tranche jouable 3 h a été vérifiée sur le build de production (`npm run preview`) :
clics d'extraction, limite 3 blocs/jour, avance de 7 jours, panne, traitement, vente et score, sans
erreur console. Les captures d'écran seront ajoutées avec celles du gameplay à partir de M5.

## Équipe

Binôme ENSIM 4A FISE. Voir `docs/ai-collaboration/journal.md` pour la répartition et l'historique
des décisions.
