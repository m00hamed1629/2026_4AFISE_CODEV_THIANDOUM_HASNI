# ADR-0002 - Simulation côté client, sans backend

- Statut : accepté
- Date : 2026-12-02
- Décideurs : binôme (validation humaine)

## Contexte

Le jeu est solo, déterministe et sauvegarde localement. La contrainte impose une webapp dockerisée
lancée en une commande. Un backend ajouterait un service, une API, une base et des secrets à gérer.

## Options

| Option                           | Avantages                                                                      | Inconvénients                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| **Client-only**                  | un seul conteneur, pas de latence, pas de secret, sauvegarde locale, CI simple | pas de classement en ligne, triche possible, sauvegarde limitée au navigateur |
| API Node + base                  | classement, comptes, anti-triche                                               | surface d'attaque, maintenance, tests supplémentaires, hors sujet pédagogique |
| API minimale pour un leaderboard | compromis                                                                      | complexité prématurée pour un jeu solo                                        |

## Décision

**Simulation entièrement dans le navigateur.** Le conteneur ne sert que des fichiers statiques via
nginx.

## Conséquences

- Positif : déploiement en une commande, aucune donnée personnelle, déterminisme facile à tester.
- Négatif : pas de classement multijoueur ni de sauvegarde cross-device.
- Mitigation : export/import de sauvegarde JSON prévu en M1, ce qui permet de partager une partie.

## Alternatives écartées

- Backend complet : rejeté pour cause de sur-ingénierie et de délai.
- Leaderboard serveur : pourra être un prolongement hors périmètre si le temps le permet.
