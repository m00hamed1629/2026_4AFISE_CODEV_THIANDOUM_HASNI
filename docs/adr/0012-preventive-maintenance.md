# ADR-0012 - Maintenance préventive de l'usine (incrément partiel M3)

- Statut : accepté
- Date : 2026-12-28
- Décideurs : binôme
- Complète : ADR-0011 (tranche jouable étendue)
- Périmètre : plus petite partie de M3 compatible avec le jeu actuel ; M3 reste partiel

## Contexte

La tranche jouable existante simule des pannes d'usine seedées : probabilité `3 %/j`, arrêt de
`2 jours` et réparation de `300 000 USD` (`incidentsSystem`, `GAMEPLAY_CONFIG`). Aucun arbitrage de
maintenance n'était proposé au joueur. M3 prévoit la maintenance préventive et corrective des
engins, leur usure et des aléas plus larges, mais le jeu actuel ne comporte ni parc d'engins
individuel, ni usure, ni pièces détachées. Le besoin immédiat est un incrément testable et
compatible avec les règles et sauvegardes existantes.

## Options

| Option                                       | Avantages                                   | Inconvénients                                            |
| -------------------------------------------- | ------------------------------------------- | -------------------------------------------------------- |
| **Option binaire de maintenance de l'usine** | petit incrément, compatible avec l'existant | ne couvre ni usure ni engins individuels                 |
| Plusieurs niveaux de maintenance             | arbitrage plus riche                        | calibration et UI supplémentaires hors du plus petit lot |
| Usure et maintenance par engin               | plus fidèle à M3                            | nécessite un parc d'engins qui n'existe pas encore       |
| Ne rien ajouter avant M2                     | aucun changement                            | aucun critère M3 n'avance                                |

## Décision

- Ajouter dans l'état le booléen `preventiveMaintenanceEnabled`, initialisé à `false`.
- Ajouter la commande `SET_PREVENTIVE_MAINTENANCE` (`enabled: boolean`), avec le code d'erreur
  `INVALID_MAINTENANCE` si le drapeau n'est pas booléen.
- Lorsque l'option est activée, prélever `20 000 USD/j` dans `incidentsSystem` avant la résolution
  des pannes et le tirage seedé, même sans panne ; ce coût peut entraîner la faillite via
  `endIfBankrupt`.
- Réduire la probabilité quotidienne de panne de `65 %` : `0,03 × (1 − 0,65) = 0,0105` (`1,05 %/j`).
  La durée d'arrêt (`2 jours`) et le coût de réparation (`300 000 USD`) restent inchangés.
- Exposer l'état, le coût quotidien et le risque de panne dans les sélecteurs et l'interface
  (sélecteur « Maintenance préventive » et ligne « Usine »).
- Passer au schéma de sauvegarde `6` avec migration non destructive `v5 → v6` initialisant
  `preventiveMaintenanceEnabled` à `false`, afin de conserver le comportement antérieur.
- Toutes les valeurs (`20 000 USD/j`, réduction `65 %`) sont des **calibrations de jeu provisoires,
  non sourcées**.

## Conséquences

- Positif : un arbitrage coût quotidien / disponibilité de l'usine est jouable, seedé et testé ; les
  scénarios existants restent inchangés lorsque l'option est désactivée ; la sauvegarde reste
  compatible.
- Négatif : M3 reste partiel ; la maintenance porte sur une usine agrégée, sans usure, sans engins
  individuels, sans pièces de rechange ni planification par équipe ; le test compare deux campagnes
  de `120 jours`, pas une année complète.
- Mitigation : tests dédiés (`maintenance.spec.ts`, migration dans `save.spec.ts`), ADR-0012,
  `docs/milestones/M3.md` marqué partiel et journal de collaboration ; le reste de M3 est listé
  comme non fait.
