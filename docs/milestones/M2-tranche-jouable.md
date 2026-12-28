# Tranche jouable 3 h - FILON

> Statut : spécification adoptée le 2026-12-28 sur GO humain. Il s'agit d'une **tranche verticale
> jouable**, pas de la réalisation complète de M2. Tous les chiffres sont des **calibrations de jeu
> provisoires**, non sourcées.

## Objectif

Livrer en 3 h une partie complète et déterministe : carte 2D colorée par teneur, extraction au clic
depuis le gradin supérieur, transport simplifié, traitement, vente, panne aléatoire, fin de partie et
score.

## Périmètre

- Grille 12 × 12 colonnes × 3 gradins (432 blocs de 10 000 t), vue 2D du gradin supérieur.
- Teneur Cu deterministe par `rng(seed, flux, index, gradin)` : zone 2 × 2 (65 %) + détail (35 %),
  entre 0,08 % et 0,85 %. Seuil minerai/stérile : 0,30 %.
- **Limite d'extraction : 3 blocs/jour (30 000 t/j)**, remise à zéro à chaque tick, affichée à
  l'écran et vérifiée par le moteur.
- Coût extraction + transport forfaitaire : 4 USD/t (2,50 + 1,50).
- Stock de minerai unique ; traitement automatique chaque jour : 20 000 t/j, 9 USD/t,
  récupération 88 %, concentré à 25 % Cu.
- Vente de tout le concentré au prix mensuel du Cu : 9 000 USD/t ± 20 % par période de 30 jours,
  payabilité 96,5 %, TC 100 USD/t de concentré.
- Frais fixes : 50 000 USD/j. Panne d'usine : 3 %/jour, 2 jours d'arrêt, réparation 300 000 USD.
- Campagne de 120 jours, trésorerie initiale 8 000 000 USD.
- Fins : 120 jours atteints ou trésorerie négative immédiate.
- Score de démonstration sur 1 000 : `Econ` 70 %, `Op` 30 %, avec
  `Econ = clamp01((trésorerie_finale − 8 M) / 40 M)` (0 en faillite) et
  `Op = clamp01(Cu_vendu / Cu_extrait)`.

## Hors périmètre explicite

Géostatistique (SGS/krigeage), incertitude géologique, pente et rampe, flotte de camions et
Dijkstra, classes de stock, rendement variable, sous-produit Au, CAPEX/royalties/impôts/NPV,
maintenance préventive, sécurité, environnement, fermeture, score officiel à 5 piliers.

## Critères d'acceptation

1. Un clic n'extrait que le gradin supérieur d'une colonne ; le gradin suivant devient visible.
2. La 4ᵉ extraction d'un même jour est refusée sans mutation ; le compteur revient à 0 au tick
   suivant et est affiché dans l'interface.
3. Le traitement consomme le stock, facture les coûts et produit du concentré ; une panne bloque
   le traitement pendant 2 jours.
4. La vente vide le concentré et crédite la trésorerie au prix affiché.
5. La partie s'arrête au jour 120 ou en cas de faillite ; l'écran de fin affiche le score et le
   détail des deux composantes.
6. Même seed + mêmes commandes = même hash d'état ; sauvegarde/chargement préservent l'état.
7. Un test de scénario mesure un jeu sélectif (`profit ≥ 40 M`) et un jeu naïf, sans ajuster les
   paramètres pour forcer le résultat ; les résultats réels sont rapportés à l'humain.
8. `npm test`, `npm run build` et `npm run lint` verts ; un commit par étape seulement après
   `npm test` et `npm run build`. Pas de tag, pas de push.

## Traçabilité

- `docs/adr/0010-tranche-jouable-3h.md` : écarts assumés par rapport à la cible M2.
- `docs/adr/0008-save-v2-migration.md` : la migration v1 → v2 est conservée (pas de rupture avec
  `v0.2.0`).
