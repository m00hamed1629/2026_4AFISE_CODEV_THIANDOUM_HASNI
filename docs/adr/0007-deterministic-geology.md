# ADR-0007 - Géologie déterministe et estimation

- Statut : accepté
- Date : 2026-12-08
- Décideurs : binôme (validation humaine)
- Complète : ADR-0003 (modèle de blocs ; voir son amendement M2-0 pour la grille)

## Contexte

M2 introduit un gisement hétérogène de 64 x 64 cellules sur 8 gradins, soit 32 768 blocs. Le joueur
doit pouvoir explorer, estimer, classifier et extraire dans un monde **incertain mais reproductible**.
La sauvegarde doit rester compacte (< 512 Ko) et une partie rechargée doit produire exactement le
même état futur qu'une partie continue.

Deux contraintes se combinent :

1. la vérité géologique est volumineuse et ne doit pas être sérialisée ;
2. l'estimation dépend de la vérité et des forages, donc elle ne doit pas être sérialisée non plus.

## Options

| Option                                         | Avantages                                                   | Inconvénients                                                            |
| ---------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------ |
| **Vérité dérivée de `(seed, geologyVersion)`** | sauvegarde compacte, reproductible, pas de fichier de carte | coût CPU au chargement, tout changement du générateur change le monde    |
| Stocker la vérité dans la sauvegarde           | chargement direct, aucune dépendance au générateur          | sauvegarde de plusieurs Mo, hash lourd, duplication                      |
| Charger un gisement statique embarqué          | simple, léger                                               | un seul gisement, pas de rejouabilité par seed, pas d'incertitude réelle |

## Décision

### Vérité géologique

- La vérité est une **fonction pure** de `(seed, geologyVersion)`, sans `Math.random()` ni
  `Date.now()`.
- `GEOLOGY_VERSION` est une constante entière du moteur. Elle est **distincte** de
  `SCHEMA_VERSION` : elle décrit le générateur, pas le format de sauvegarde. Sa valeur initiale en
  M2 est `1`.
- La vérité est générée **paresseusement**, mémoïsée, puis réutilisée tant que la clé
  `(seed, geologyVersion)` ne change pas.
- Elle n'est **jamais sauvegardée**. Au chargement, elle est régénérée avant toute lecture.
- Toute modification du générateur qui change les sorties impose un incrément de
  `GEOLOGY_VERSION`. Une sauvegarde d'une version antérieure est alors soit migrée explicitement,
  soit refusée avec un message clair ; aucun « best effort » silencieux.

### Génération

- SGS 2D par gradin, variogramme sphérique unique seedé (pépite, portée, palier).
- Krigeage simple local borné pour le conditionnement ; itération déterministe `x`, puis `y`, puis
  `z`.
- Transformation lognormale des teneurs Cu ; Au corrélé au Cu avec un bruit contrôlé.
- Lithologie, type de minerai et soufre dérivés de la profondeur et de la position dans le système
  porphyrique.
- Tirage gaussien par **table de quantiles** ou approximation rationnelle stable, afin d'éviter les
  écarts de résultat entre moteurs JavaScript sur les fonctions transcendantes.
- Flux RNG stable : `rng(seed, 'geology', bench, cellIndex)`, avec un index de cellule calculé par
  arithmétique entière et non par l'ordre d'énumération d'un objet.
- Les paramètres vivent dans `src/engine/config/balance/geology.ts`, avec unité, plage et statut de
  calibration provisoire.

### Exploration et estimation

- Un forage est identifié par ses coordonnées `(x, y, depthBenches)` et non par son rang
  d'insertion. Son bruit analytique est dérivé de la seed et de ses coordonnées, de sorte qu'ajouter
  un forage ne modifie pas les analyses des forages existants.
- L'estimation est un **krigeage simple local 2D par gradin**, avec prior égal à la moyenne ou à la
  dérive globale du gradin.
- Chaque bloc exposé reçoit : teneur estimée Cu, teneur estimée Au, variance, classe de ressource.
- Classification simplifiée par seuils de distance et de nombre d'échantillons :
  `measured`, `indicated`, `inferred`.
- Les estimations ne sont **pas sauvegardées** : elles sont recalculées depuis la vérité et les
  forages, puis mémoïsées par `(seed, geologyVersion, forages)`.
- À l'extraction, la teneur réelle est révélée ; l'écart estimation/réel alimente la réconciliation.

### Repli contrôlé

Si le krigeage local dépasse le budget de performance ou produit un système singulier, le système
utilise un **IDW borné** avec les mêmes échantillons et le même voisinage. Le repli est :

- déterministe et testé ;
- signalé dans les métriques de qualité (indicateur de méthode, pas de valeur cachée) ;
- documenté dans `docs/milestones/M2.md`.

### Cut-off technique

- Le cut-off M2 est **technique** : `CuEq = Cu + facteurAu x Au`, avec `facteurAu` constant.
- Le facteur est une constante de calibration, dérivée d'ordres de grandeur de valeur relative et de
  récupérations par défaut. Ce n'est **pas** un cut-off économique et il ne lit aucun prix au
  runtime.
- Trois destinations : usine, stock basse teneur, verse. Les seuils sont des paramètres de config.

## Conséquences

- Positif : sauvegarde compacte, rejouabilité par seed, déterminisme testable, pas de carte
  embarquée.
- Positif : le joueur peut comparer plusieurs cut-offs sur le même gisement.
- Négatif : le chargement paie la génération (cible ≤ 2 s desktop) et toute évolution du générateur
  casse la compatibilité géologique.
- Négatif : une estimation 2D par gradin reste approximative par rapport à une vraie 3D.
- Mitigation : `GEOLOGY_VERSION`, cache, benchmark dès M2-1, repli IDW documenté, classification
  explicitement simplifiée.

## Limites assumées

- Pas de géostatistique 3D complète, pas de change of support, pas d'anisotropie multiple.
- Un seul variogramme par variable et par gradin.
- La vérité n'étant pas persistée, un futur mécanisme qui modifierait la géologie en cours de partie
  devra stocker un **delta explicite**.
- Le déterminisme inter-navigateurs doit être vérifié : les opérations flottantes de base sont
  stables, les fonctions transcendantes ne le sont pas toujours, d'où la table de quantiles.

## Alternatives écartées

- Stocker la vérité : rejeté pour la taille et la redondance.
- Gisement statique : rejeté pour la rejouabilité et l'incertitude.
- SGS 3D complète : rejetée pour le coût de développement et de performance à ce stade.
