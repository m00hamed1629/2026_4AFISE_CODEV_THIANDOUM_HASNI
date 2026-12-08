# ADR-0005 - Rendu Canvas 2D

- Statut : accepté
- Date : 2026-12-02
- Décideurs : binôme (validation humaine)

## Contexte

La vue de la mine est une grille de 64 x 64 cellules (48 x 48 en M0, portée à 64 x 64 par
l'amendement M2-0 de l'ADR-0003) avec plusieurs couches (relief, gradins,
rampes, engins, overlays). L'interface doit rester fluide et le rendu doit rester indépendant de la
réactivité Vue.

## Options

| Option         | Avantages                                                   | Inconvénients                                                 |
| -------------- | ----------------------------------------------------------- | ------------------------------------------------------------- |
| **Canvas 2D**  | natif, léger, contrôle total du dessin, adapté à une grille | pas de scène graph, tout est manuel                           |
| SVG / DOM      | accessible, simple pour peu d'éléments                      | des milliers de nœuds, lourd et lent                          |
| PixiJS / WebGL | performant, riche                                           | dépendance supplémentaire, complexité inutile à cette échelle |

## Décision

**Canvas 2D**, avec un renderer isolé qui lit un view model dérivé de l'état.

## Conséquences

- Positif : pas de dépendance de rendu, performance prévisible, possibilité d'exporter une image.
- Négatif : pas de composants DOM par cellule, il faut gérer la caméra et les clics à la main.
- Mitigation : structurer le renderer en couches et écrire des tests de projection (coordonnées
  monde vers écran).

## Alternatives écartées

- SVG/DOM : rejeté pour la performance et le nombre de nœuds.
- PixiJS : rejeté pour éviter une dépendance non justifiée (règle « pas de sur-ingénierie »).
