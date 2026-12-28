# ADR-0010 - Tranche verticale jouable en 3 h

- Statut : accepté
- Date : 2026-12-28
- Décideurs : humain (GO explicite, avec 4 amendements)

## Contexte

L'échéance impose une démonstration jouable en 3 h de travail solitaire, avant la réalisation
complète des milestones M2 à M6. La cible documentée (64 × 64 × 8, géostatistique, Dijkstra, score
à 5 piliers, campagne de 2 190 jours) est hors de portée dans ce budget sans sacrifier la
traçabilité ni les tests.

## Décision

Une **tranche verticale autonome** est livrée dans le même dépôt, sans modifier les ADR M2+ :

| Élément    | Tranche 3 h                          | Cible M2+ conservée           | Justification                             |
| ---------- | ------------------------------------ | ----------------------------- | ----------------------------------------- |
| Grille     | 12 × 12 × 3                          | 64 × 64 × 8 (ADR-0003/0009)   | lisibilité au clic, rendu et save légers  |
| Géologie   | RNG direct zone 2 × 2 + détail       | SGS + krigeage (ADR-0007)     | pas de géostatistique en 3 h              |
| Transport  | coût forfaitaire 4 USD/t             | Dijkstra sur rampe (ADR-0009) | pas de flotte ni de routage               |
| Extraction | 3 blocs/j max, remis à zéro par tick | séquence pente + rampe        | contrainte de rythme simple et testable   |
| Durée      | 120 jours                            | 2 190 jours (~6 ans)          | boucle complète jouable en session courte |
| Score      | démo 2 composantes, 70/30            | 5 piliers (ADR-0006)          | aucun KPI Safety/Env/Legacy simulé        |
| Sauvegarde | schéma 2 avec migration v1 → v2      | ADR-0008                      | compatibilité avec `v0.2.0` conservée     |

Le score de démonstration est **explicitement non officiel** ; `docs/scoring.md` reste la référence
du score final. L'objectif de profit de la composante Econ est fixé à **40 000 000 USD** sans
ajustement a posteriori pour faire passer un scénario.

## Conséquences

- Positif : partie complète, déterministe et testée dans le budget ; socle moteur réutilisable.
- Négatif : écarts domaine assumés et listés dans `docs/milestones/M2-tranche-jouable.md`.
- Négatif : la grille et la géologie de la tranche ne sont pas compatibles avec les sauvegardes
  M2 futures ; une migration dédiée sera nécessaire si la tranche sert de point de départ.
- Mitigation : ADR dédié, spécification séparée, sélecteurs et systems isolés dans `src/engine/`.
