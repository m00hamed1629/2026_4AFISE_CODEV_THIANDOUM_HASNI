# ADR-0001 - Stack frontend : Vue 3 + Vite + TypeScript

- Statut : accepté
- Date : 2026-12-02
- Décideurs : binôme (validation humaine)

## Contexte

Le projet impose un framework JS exclusif pour le frontend. Le jeu est une interface de gestion
dense en panneaux, tableaux et jauges, avec une vue 2D de la mine. L'équipe est un binôme avec
3 à 5 semaines et un objectif de fidélité métier.

## Options

| Option                | Avantages                                                                                                 | Inconvénients                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **Vue 3 + Vite + TS** | Composition API lisible, réactivité adaptée aux dashboards, build rapide, bundle léger, pas de SSR imposé | écosystème un peu moins vaste que React                                                             |
| Next.js (React)       | écosystème riche, recrutement facile                                                                      | SSR/hydratation inutiles pour une simulation client, complexité de configuration, bundle plus lourd |
| Angular               | TS-first, structure forte, CLI complète                                                                   | verbeux pour un petit projet, courbe d'apprentissage, plus lourd                                    |

## Décision

**Vue 3 + Vite + TypeScript strict**, Pinia pour l'état UI, Vitest pour les tests, Canvas 2D pour le
rendu de la mine.

## Conséquences

- Positif : développement rapide, séparation claire UI / moteur, build statique trivial à dockeriser.
- Négatif : il faudra discipliner l'équipe pour ne pas mettre de logique métier dans les composants.
- Mitigation : le moteur est un dossier TypeScript pur, sans import Vue, testé indépendamment.

## Alternatives écartées

- Next.js : apporte du SSR dont le jeu n'a pas besoin et complique le déterminisme côté client.
- Angular : surdimensionné pour un binôme et un délai court.
