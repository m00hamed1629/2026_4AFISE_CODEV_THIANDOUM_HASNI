# ADR-0003 - Modèle de blocs 2.5D et logistique analytique

- Statut : accepté, **amendé le 2026-12-08 (M2-0)**
- Date : 2026-12-02
- Décideurs : binôme (validation humaine)

## Contexte

La fidélité minière demande un gisement hétérogène, des gradins et une logistique de transport
crédible. Une simulation 3D complète avec des camions agents serait plus réaliste mais coûteuse en
temps de développement, en performance et en lisibilité.

## Options

| Option                                               | Avantages                                                                       | Inconvénients                                                         |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **2.5D : colonnes de blocs + logistique analytique** | gradins et profondeur visibles, coût par tonne réaliste, performance excellente | pas de géométrie 3D complexe, files d'attente approximées             |
| 3D voxels + agents camions                           | très fidèle                                                                     | lourd, difficile à rendre en 2D, risque de dépasser le délai          |
| 2D pure sans élévation                               | simple                                                                          | perte de la contrainte de pente et du coût de transport en profondeur |

## Décision

- Gisement : grille 48 x 48, colonnes de 8 blocs de 10 m, simulation géostatistique 2D par niveau.
- Site : élévation par cellule, contrainte de pente, rampe, distance de transport par plus court
  chemin.
- Logistique : débit effectif calculé par un modèle de files d'attente (match factor), pas par des
  agents camions individuels.

## Conséquences

- Positif : le coût de transport augmente avec la profondeur, la pente contraint la séquence, le
  joueur ressent la géologie et la géotechnique.
- Négatif : les sprites de camions sont illustratifs et ne représentent pas chaque trajet réel.
- Mitigation : documenter clairement la simplification (H1 et H6 du modèle de domaine) et afficher
  les débits calculés dans l'UI.

## Alternatives écartées

- 3D complète : rejetée pour le délai et la performance.
- 2D sans élévation : rejetée car elle supprime deux mécaniques centrales.

## Amendement M2-0 (2026-12-08)

La grille de référence passe de **48 x 48** à **64 x 64** cellules, toujours avec 8 gradins de 10 m
et des blocs de 20 x 20 x 10 m (4 000 m³). Cette révision est validée par l'humain lors du GO M2-0.

| Élément                 | M0 (48 x 48) | M2 (64 x 64) |
| ----------------------- | -----------: | -----------: |
| Cellules                |        2 304 |        4 096 |
| Blocs                   |       18 432 |       32 768 |
| Roche totale indicative |      ~199 Mt |      ~354 Mt |
| Côté de la mine         |       ~960 m |     ~1 280 m |
| Minerai cible           |     45–55 Mt |     55–60 Mt |

Conséquences :

- La contrainte de pente et la rampe restent identiques dans leur principe.
- Le budget de performance est redéfini pour 64 x 64 (voir `docs/milestones/M2.md`) : le rendu Canvas
  reste adapté, la géostatistique passe en voisinage local et le transport est mémoïsé.
- La logistique reste analytique (match factor), sans agents camions.
- Les décisions de génération et d'estimation sont précisées dans l'ADR-0007 ; celles de pente, de
  rampe et de transport dans l'ADR-0009.
