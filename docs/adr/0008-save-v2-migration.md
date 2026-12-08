# ADR-0008 - Sauvegarde v2 et migration depuis v1

- Statut : accepté
- Date : 2026-12-08
- Décideurs : binôme (validation humaine)

## Contexte

M1 a livré une sauvegarde `schemaVersion = 1` volontairement minimale : `seed`, `tick`, `cashUsd`,
`companyName`. M2 ajoute une mine, des forages, une file de planification, des stocks, une usine, des
métriques et une version de générateur géologique.

La référence stable `v0.2.0` doit rester lisible par l'application M2. Une sauvegarde v1 ne contient
aucune donnée minière : la migration ne peut pas « inventer » une partie M2, elle doit reprendre le
temps écoulé avec une mine vierge. La migration doit être non destructive et testable sans UI.

## Options

| Option                                          | Avantages                                                             | Inconvénients                                   |
| ----------------------------------------------- | --------------------------------------------------------------------- | ----------------------------------------------- |
| **Lire v1 et v2, écrire v2, migrer en mémoire** | compatibilité, aucun fichier utilisateur supprimé, migration testable | deux validateurs à maintenir                    |
| Refuser v1                                      | simple                                                                | rupture avec `v0.2.0`, mauvaise expérience      |
| Réécrire la v1 sur place                        | apparemment simple                                                    | destructif, risque de perte, difficile à tester |

## Décision

### Format

- `SCHEMA_VERSION = 2` et `ENGINE_VERSION = 0.3.0` à partir de M2.
- Enveloppe v2 : `schemaVersion`, `engineVersion`, `geologyVersion`, `seed`, `tick`, `state`.
- Le DTO sérialisé est **explicite** et séparé de l'état runtime. Les `TypedArray` ne sont jamais
  sérialisés tels quels : ils sont convertis en tableaux compacts au moment de l'encodage.
- Aucune vérité géologique et aucune estimation dérivée ne sont écrites.
- `createSave` encode ; `parseSave` valide puis décode. Le hash canonique porte sur le DTO, pas sur
  l'objet runtime.

### Validation

Avant toute migration :

- enveloppe et état doivent être des objets ;
- `schemaVersion`, `seed` et `tick` sont des entiers finis ; `seed >= 0`, `tick >= 0` ;
- les métadonnées de l'enveloppe sont cohérentes avec l'état ;
- les longueurs de `extractedBenches` et des tableaux de blocs sont exactes ;
- les coordonnées sont dans les bornes ;
- tonnes, teneurs, coûts et capacités sont finis, non négatifs et dans les plages de calibration ;
- la taille des forages et de la file est bornée ;
- la version inconnue est refusée avec un message explicite.

Une sauvegarde v1 invalide est **rejetée avant migration**. Une version inconnue n'est jamais
interprétée comme une version proche.

### Migration v1 vers v2

Migration pure `migrateV1ToV2(envelopeV1)`, sans accès UI ni stockage :

| Champ                       | Traitement                        |
| --------------------------- | --------------------------------- |
| `seed`                      | conservé                          |
| `tick`                      | conservé                          |
| `cashUsd`                   | conservé, inchangé                |
| `companyName`               | conservé                          |
| `schemaVersion`             | passe à 2                         |
| `geologyVersion`            | version courante du moteur        |
| `extractedBenches`          | zéros sur toute la grille         |
| `drillHoles`, `queue`       | tableaux vides                    |
| `activeTask`                | absent                            |
| `cutoff`, `stockpileCutoff` | valeurs par défaut de calibration |
| `fleet`                     | parc par défaut                   |
| `stockpiles`, `wasteDump`   | vides / tonnage nul               |
| `plant`                     | paramètres par défaut             |
| `metrics`                   | cumuls à zéro                     |

Conséquence : une sauvegarde v1 au tick 10 est reprise **au tick 10**, avec une mine vierge. Aucun
forage, aucune extraction et aucun coût ne sont rétroactivement ajoutés.

### Chaîne de migration

- Une fonction par transition (`v1 -> v2`, puis plus tard `v2 -> v3`, etc.).
- Une version cible se lit par composition des transitions successives.
- Aucune transition ne modifie l'objet d'entrée.
- Le DTO v2 produit est validé à nouveau avant d'être accepté.

### Stockage local

- Nouvelle clé `filon.save.v2`.
- Lecture : v2 d'abord, puis fallback sur `filon.save.v1`.
- Si les deux clés existent, v2 est prioritaire.
- La v1 **n'est pas supprimée automatiquement** : migration non destructive.
- L'écriture se fait en v2 au prochain `saveLocal`.
- L'export fichier écrit toujours v2 ; l'import accepte v1 et v2.

## Conséquences

- Positif : les sauvegardes `v0.2.0` restent lisibles, la migration est testable et non destructive.
- Positif : M3 et M4 pourront ajouter `v3`/`v4` par transitions successives sans réécrire le codec.
- Négatif : deux validateurs et une fixture v1 à maintenir.
- Négatif : une application M1 ne lit pas v2 ; c'est attendu et documenté.
- Mitigation : fixture v1 réelle, tests de rejet, test de round-trip, test de reprise à tick avancé,
  taille maximale contrôlée.

## Tests exigés

- Round-trip v2 exact et hash stable.
- Migration d'une fixture v1 non canonique au tick 10, avec champs supplémentaires ignorés.
- Rejet d'une v1 malformée avant migration.
- Refus d'une version inconnue.
- Priorité de la clé v2 et conservation de la clé v1.
- Taille d'une sauvegarde v2 < 512 Ko.

## Limites assumées

- Pas de rétrocompatibilité descendante : M1 ne lit pas v2.
- La migration ne reconstitue pas une partie minière absente de la v1.
- Une sauvegarde v2 dont `geologyVersion` ne correspond plus au générateur est migrée uniquement si
  une transition géologique existe ; sinon elle est refusée explicitement.

## Alternatives écartées

- Refuser v1 : rejeté pour la continuité avec `v0.2.0`.
- Migrer en réécrivant la clé v1 : rejeté car destructif et non testable simplement.
- Stocker la vérité pour simplifier : rejeté (voir ADR-0007).
