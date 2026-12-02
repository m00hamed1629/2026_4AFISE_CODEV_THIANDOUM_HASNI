# ADR-0003 - Modèle de blocs 2.5D et logistique analytique

- Statut : accepté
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
