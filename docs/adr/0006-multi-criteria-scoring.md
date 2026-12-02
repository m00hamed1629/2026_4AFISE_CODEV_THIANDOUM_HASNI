# ADR-0006 - Score multicritère à plafonds

- Statut : accepté
- Date : 2026-12-02
- Décideurs : binôme (validation humaine)

## Contexte

Un serious game minier doit évaluer la performance globale, pas seulement le profit. Un score
uniquement économique récompenserait des pratiques dangereuses ou polluantes, contraires au
domaine et à l'intention pédagogique.

## Options

| Option                              | Avantages                               | Inconvénients                                          |
| ----------------------------------- | --------------------------------------- | ------------------------------------------------------ |
| **Multicritère pondéré + plafonds** | reflète le métier, lisible, pédagogique | pondérations subjectives, risque de compensation       |
| Score économique unique             | simple                                  | récompense les mauvaises pratiques, contredit le sujet |
| Score par objectifs (étoiles)       | motivant                                | peu granulaire, difficile à comparer                   |
| Simulation sans score               | réaliste                                | pas de gamification, contrainte non respectée          |

## Décision

Score sur 1000 points : Econ 30 %, Safety 25 %, Env 20 %, Prod 15 %, Legacy 10 %, avec plafonds
durs (fatalité 400, rupture de digue 300, retrait de permis, faillite). Les KPI sont mesurés, pas
achetés.

## Conséquences

- Positif : le joueur doit arbitrer, pas optimiser une seule dimension ; le message passe.
- Négatif : l'équilibrage est plus délicat ; il faut calibrer des bornes.
- Mitigation : trois scénarios de référence (safe, reckless, bankrupt) testés en M4, paramètres
  externalisés et documentés.

## Alternatives écartées

- Score unique économique : rejeté, contredit le sujet et l'éthique du domaine.
- Étoiles par objectif : rejeté, trop binaire pour un jeu de gestion.
