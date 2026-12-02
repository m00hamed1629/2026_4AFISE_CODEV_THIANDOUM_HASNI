# ADR-0004 - Simulation déterministe et RNG par flux

- Statut : accepté
- Date : 2026-12-02
- Décideurs : binôme (validation humaine)

## Contexte

Le jeu doit être testable, reproductible et équitable. Les bugs de simulation sont difficiles à
reproduire si l'aléatoire dépend de l'ordre des appels ou de l'horloge système. Le score final doit
pouvoir être recalculé à partir d'une sauvegarde.

## Options

| Option                                   | Avantages                                                         | Inconvénients                           |
| ---------------------------------------- | ----------------------------------------------------------------- | --------------------------------------- |
| **RNG seedé par flux + fonctions pures** | reproductible, testable, ajout de système sans casser les tirages | discipline de code stricte              |
| `Math.random()` global                   | simple                                                            | non reproductible, tests instables      |
| RNG global seedé                         | reproductible                                                     | l'ordre des appels change les résultats |
| Enregistrement vidéo de la partie        | très fidèle                                                       | lourd, inutilisable pour les tests      |

## Décision

- Aucun `Math.random()` ni `Date.now()` dans `engine/`.
- Un flux par usage : `rng(seed, streamName, tick, index)`.
- `applyTick` et `applyCommand` sont pures et retournent un nouvel état.
- Sauvegarde = `{ schemaVersion, seed, tick, state }`.
- Test de référence : hash canonique de l'état identique sur deux exécutions.

## Conséquences

- Positif : bugs reproductibles, scénarios de calibration fiables, score vérifiable.
- Négatif : interdit les raccourcis (pas de random dans un composant, pas d'horloge implicite).
- Mitigation : règle inscrite dans `AGENTS.md` et vérification par revue de code.

## Alternatives écartées

- RNG global : rejeté car l'ordre des appels rend les tests fragiles.
- Horloge système : rejetée car elle empêche le déterminisme.
