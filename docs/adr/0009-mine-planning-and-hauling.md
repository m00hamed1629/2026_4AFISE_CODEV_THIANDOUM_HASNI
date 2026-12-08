# ADR-0009 - Planification minière, pente et transport

- Statut : accepté
- Date : 2026-12-08
- Décideurs : binôme (validation humaine)
- Complète : ADR-0003 (modèle 2.5D et logistique analytique)

## Contexte

M2 doit rendre crédibles trois mécaniques liées :

1. **Séquence** : on ne peut pas extraire un bloc flottant ni creuser une falaise instable.
2. **Accès** : le fond de fosse doit rester relié à la surface par une rampe.
3. **Coût** : le transport doit coûter plus cher quand le bloc est profond ou éloigné de l'usine.

La grille passe à 64 x 64 x 8 (ADR-0003 amendé). Un calcul de plus court chemin complet à chaque
tick serait inutile : la topologie ne change qu'à l'extraction. Le rendu Canvas doit rester fluide et
le moteur doit rester déterministe.

## Options

| Option                                                             | Avantages                                                          | Inconvénients                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| **Dijkstra sur rampe + surface, mémoïsé par version d'extraction** | distance crédible, coût croissant avec la profondeur, déterministe | implémentation et cache à tester                     |
| Distance analytique seule                                          | très rapide, simple                                                | ignore la topologie et la rampe, moins fidèle        |
| Dijkstra complet à chaque tick                                     | toujours à jour                                                    | coût CPU inutile, variance de performance            |
| Agents camions                                                     | très fidèle                                                        | hors périmètre M2, coût de développement et de rendu |

## Décision

### Extraction et pente

- Extraction **strictement descendante** : un bloc n'est extractible que si tous les blocs de sa
  colonne au-dessus de lui sont retirés.
- Un bloc déjà extrait ne peut pas l'être deux fois.
- La pente est contrôlée sur le voisinage de 8 cellules : l'écart d'élévation après extraction doit
  rester sous un seuil dépendant de `slopeClass`.
- Une extraction qui viole la pente est **refusée** avec un code explicite et un message lisible ;
  elle ne modifie pas l'état.
- Aucune géotechnique détaillée (cohésion, fractures, nappe) en M2.

### Rampe

- La rampe est un **corridor logique déterministe**, représenté par un masque sur la grille.
- Elle relie la surface aux gradins accessibles et sert au calcul de distance et au rendu.
- Simplification M2 : les blocs ne sont pas bloqués par la rampe. Un bloc situé sous la rampe peut
  être extrait ; la rampe est alors considérée comme déplacée.
- Cette simplification est documentée dans le modèle de domaine et ne doit pas être présentée comme
  une géométrie de rampe réelle.

### Transport

- Deux destinations fixes : usine et verse. Les stocks sont traités comme des destinations
  intermédiaires du système de flux.
- Distance = plus court chemin pondéré sur la grille, avec :
  - un coût horizontal par cellule ;
  - une pénalité de pente ;
  - une prise en compte de la profondeur par le cheminement effectif.
- Le calcul part des destinations et remplit une carte de distances, puis chaque cellule lit sa
  valeur. L'itération est ordonnée et les égalités sont tranchées par index de cellule.
- Le résultat est **mémoïsé par version d'extraction** : le cache est invalidé uniquement quand la
  topologie change, pas à chaque tick.
- Budget : Dijkstra complet ≤ 30 ms médian et ≤ 60 ms p95 sur 64 x 64, uniquement après extraction.
- **Repli contrôlé** : si le budget est dépassé ou si aucun chemin n'existe, une formule analytique
  `distance horizontale + profondeur / pente de rampe` est utilisée. Le repli est déterministe,
  testé et signalé dans les métriques techniques.

### Parc et match factor

Le parc est **agrégé** en M2 : un nombre de pelles et un nombre de camions, sans engin individuel.

- Capacité pelle = pelles x godet x facteur de remplissage x cycles/heure.
- Capacité camions = camions x charge utile x cycles/heure ; le temps de cycle dépend de la distance.
- `matchFactor = capacité camions / capacité pelles`.
- Débit effectif = `min(capacité pelles, capacité camions) x disponibilité x pénalité de file`.
- La disponibilité est une constante de calibration en M2 ; M3 la remplacera par un calcul d'usure,
  de pannes et de maintenance derrière la même interface.

### Interface préparée pour M3

Les systèmes de chargement et de transport consomment un **fournisseur de capacité** et une
**politique de disponibilité**, pas des constantes lues directement. M3 pourra fournir une
implémentation par engin individuel sans réécrire la planification ni le tick.

## Conséquences

- Positif : la séquence est contrainte, le coût augmente avec la profondeur, le tick reste rapide.
- Positif : le cache évite de recalculer Dijkstra à chaque jour.
- Négatif : la rampe logique est une simplification forte ; le trafic réel n'est pas simulé.
- Négatif : le coût de transport dépend d'une topologie mise à jour par extraction, donc le cache
  doit être invalidé correctement.
- Mitigation : tests de pente, de connectivité, de monotonie du coût avec la profondeur,
  d'invalidation du cache et de déterminisme des égalités.

## Limites assumées

- Pas de géométrie de rampe à pente maximale vérifiée bloc par bloc.
- Pas de files d'attente dynamiques, pas de trafic, pas d'engins individuels.
- La pente est un seuil agrégé par `slopeClass`, pas un calcul de stabilité.
- Le repli analytique est moins fidèle ; il doit rester exceptionnel et visible.

## Alternatives écartées

- Distance purement analytique : rejetée comme solution principale, conservée comme repli.
- Recalcul à chaque tick : rejeté pour le coût CPU.
- Agents camions : reportés à M5/M6 au plus tôt, hors périmètre M2.
