# Modèle de domaine - FILON

> Statut : validé en M0 (2026-12-02), **révisé en M2-0 (2026-12-08)** pour la grille 64 x 64 et les
> mécanismes de géologie, de sauvegarde et de transport. Toute évolution passe par une mise à jour de
> ce fichier et une validation humaine.
>
> Portée : mine **à ciel ouvert**, gisement **porphyre Cu-Au**, campagne de **6 ans**. La simulation
> vise la fidélité des **processus et arbitrages** du domaine, pas la reproduction d'un site réel.

## 1. Intention de modélisation

Le jeu doit faire émerger trois tensions réelles du métier :

1. **Incertitude géologique** : on ne connait jamais la teneur exacte avant d'avoir mine. Investir
   en exploration réduit l'incertitude mais coûte du temps et de l'argent.
2. **Arbitrage teneur / volume / coût** : la teneur de coupure, le ratio stérile/minerai et le
   dimensionnement du parc d'engins déterminent la rentabilité, mais aussi la durée de vie et la
   pression sur les ressources.
3. **Licence sociale et réglementaire** : sécurité, eau, poussière, résidus, réhabilitation. Une
   mine rentable qui tue ou pollue perd sa raison d'exister (et sa concession).

## 2. Références de cadrage

Références identifiées pour ancrer le modèle. **Aucune valeur numérique n'a encore été extraite page
à page** : les paramètres de la section 10 sont des ordres de grandeur à calibrer et à sourcer en M2.

| Référence                                                                      | Usage prévu                                       |
| ------------------------------------------------------------------------------ | ------------------------------------------------- |
| Hustrulid, Kuchta & Martin, _Open Pit Mine Planning and Design_                | gradins, rampes, planification, dilution          |
| _SME Mining Engineering Handbook_ (3e éd.)                                     | équipements, forage/tir, maintenance, ventilation |
| JORC Code (2012) / NI 43-101                                                   | classification des ressources et réserves         |
| ICMM, _Global Industry Standard on Tailings Management_ (2020)                 | parc à résidus, stabilité, gouvernance            |
| IFC, _Performance Standards on Environmental and Social Sustainability_ (2012) | impacts, communautés, réhabilitation              |
| LME / CME (données publiques)                                                  | ordres de grandeur des prix des métaux            |
| ADEME Base Empreinte / lignes directrices IPCC                                 | facteurs d'émission énergie et carburant          |
| USGS _Minéral Commodity Summaries_                                             | contextes de production et de prix                |

## 3. Échelles et unités

| Paramètre                | Valeur cible         | Unité    | Note                           |
| ------------------------ | -------------------- | -------- | ------------------------------ |
| Cellule de la grille     | 20 x 20              | m        | maille de sélection            |
| Grille                   | 64 x 64              | cellules | ~1 280 m de côté (M2-0)        |
| Hauteur de gradin        | 10                   | m        | 8 gradins, profondeur max 80 m |
| Bloc élémentaire         | 20 x 20 x 10 = 4 000 | m3       | ~10,4-11,6 kt à 2,6-2,9 t/m3   |
| Roc total en place       | ~300-354             | Mt       | 64 x 64 x 8 blocs              |
| Minerai économique cible | ~55-60               | Mt       | à calibrer selon le cut-off    |
| Débit usine nominal      | 10                   | Mt/an    | ~27 kt/j                       |
| Tick                     | 1                    | jour     | 3 postes de 8 h agrégés        |
| Campagne                 | 2 190                | ticks    | 6 ans                          |
| Vitesses                 | x1, x4, x16          | -        | x4 vise 15-25 min de partie    |
| Monnaie                  | USD constant         | -        | pas d'inflation, pas de change |

## 4. Chaîne de valeur simulée

```text
[1] Prospection            [2] Planification        [3] Opérations
 forages, estimation  -->  cut-off, séquence   -->  forage -> tir -> chargement -> transport
 ressources/réserves       rampes, verses           |
                                                    v
[7] Fermeture  <--  [6] Vente / marché  <--  [5] Stockage  <--  [4] Traitement
 réhabilitation       concentré, TC/RC        minerai / concentré    concassage, broyage, flottation
```

Boucle de gestion : observations -> décision -> commande -> tick -> conséquences -> indicateurs.

## 5. Entités

### 5.1 Gisement et modèle de blocs

Modèle **2.5D** : chaque cellule porte une colonne de 1 à 8 blocs de 10 m.

| Attribut           | Type   | Rôle                                          |
| ------------------ | ------ | --------------------------------------------- |
| `rockType`         | enum   | minéralisé / stérile / transition             |
| `lithology`        | enum   | roche encaissante, porphyre, brèche           |
| `oreType`          | enum   | oxyde / sulfure primaire / sulfure secondaire |
| `gradeCu`          | nombre | teneur cuivre, % masse                        |
| `gradeAu`          | nombre | teneur or, g/t                                |
| `density`          | nombre | t/m3                                          |
| `hardness`         | nombre | indice de broyabilité (BWi), kWh/t            |
| `sulfideS`         | nombre | % soufre sulfure, pilote le drainage acide    |
| `estimatedGradeCu` | nombre | estimation visible par le joueur              |
| `gradeVariance`    | nombre | incertitude de l'estimation                   |
| `resourceClass`    | enum   | inferred / indicated / measured               |

- **Génération** : simulation géostatistique 2D par niveau (SGS) avec variogramme seedé (pépite,
  portée, palier). La vérité terrain est une **fonction pure de `(seed, geologyVersion)`** : elle est
  générée une fois, mémoïsée, et **jamais sauvegardée**. Au chargement, elle est régénérée à
  l'identique avant toute lecture. Toute modification du générateur impose un incrément de
  `geologyVersion` et une migration ou un refus explicite (ADR-0007).
- **Estimation** : le joueur réalise des forages. Chaque forage échantillonne la vérité avec un bruit
  analytique déterministe, puis un krigeage simple local 2D par gradin produit teneur estimée,
  variance et classification. Les estimations sont dérivées et mémoïsées, jamais sauvegardées ; un
  repli IDW contrôlé est possible si le krigeage dépasse le budget de performance.
- **Réconciliation** : au minage, la teneur réelle est révélée. L'écart estimation/réel est mesuré
  (indicateur de qualité géologique) et peut déclencher des surprises.
- **Réserve** : quantité au-dessus du cut-off, corrigée par les facteurs miniers (dilution, pertes),
  dans les classes indiquée/mesurée.

### 5.2 Site

| Attribut           | Rôle                                                        |
| ------------------ | ----------------------------------------------------------- |
| `elevation[cell]`  | altitude courante, diminue d'un gradin par extraction       |
| `bench[cell]`      | nombre de gradins restants                                  |
| `slopeClass[cell]` | qualité du massif, plafonne l'écart entre cellules voisines |
| `ramp[cell]`       | appartenance au réseau de rampes                            |
| `pitFloor`         | fond de fosse, évolutif                                     |
| `wasteDump`        | verse à stériles, capacité et stabilité                     |
| `stockpiles[]`     | aires de stockage par classe de teneur                      |
| `tailingsDam`      | parc à résidus, volume, revanche, risque                    |

- **Contrainte de pente** : pour extraire un bloc, l'écart d'élévation avec les cellules voisines doit
  rester sous un seuil dépendant de `slopeClass`. Une violation augmente le risque d'éboulement.
- **Rampe** : obligatoire pour relier le fond de fosse à la surface ; pente maximale ~10 % ; la
  distance de transport est un plus court chemin pondéré par la pente.

### 5.3 Engins

| Famille               | Attributs principaux                                |
| --------------------- | --------------------------------------------------- |
| Foreuse               | taux de pénétration (m/h), coût horaire, usure      |
| Pelle / chargeuse     | capacité godet, temps de cycle, taux de remplissage |
| Tombereau             | charge utile, temps de cycle, consommation, état    |
| Bulldozer / niveleuse | entretien des pistes, disponibilité des rampes      |
| Concasseur primaire   | débit, énergie, ouverture                           |
| Broyeur               | débit, énergie, finesse                             |
| Convoyeur / pompe     | débit, disponibilité                                |

Chaque engin porte : `capacity`, `availability`, `utilization`, `condition` (0-100), `hoursSinceService`,
`failureRate`, `maintenanceCost`, `fuelPerHour` ou `powerDraw`.

### 5.4 Personnel

| Rôle                   | Fonction                        | Compétence critique    |
| ---------------------- | ------------------------------- | ---------------------- |
| Mineur                 | extraction, soutien             | sécurité               |
| Foreur                 | forage                          | productivité           |
| Boutefeu               | tir (certification obligatoire) | sécurité               |
| Conducteur d'engin     | transport, chargement           | productivité, sécurité |
| Géologue               | estimation, réconciliation      | qualité des réserves   |
| Ingénieur minier       | planification, séquence         | arbitrages             |
| Responsable sécurité   | procédures, inspection          | conformité             |
| Technicien maintenance | préventive et corrective        | disponibilité          |

Chaque personne : `skill`, `fatigue`, `morale`, `salary`, `certifications`, `shift`. Les effectifs
sont agrégés par équipe pour la performance, mais les rôles clés sont nommés (manager, géologue
chef, responsable sécurité) car ils portent des décisions.

### 5.5 Usine de traitement

| Étage                       | Rôle                      | Paramètre de jeu                                  |
| --------------------------- | ------------------------- | ------------------------------------------------- |
| Concassage primaire         | réduction granulométrique | ouverture, débit, énergie                         |
| Broyage                     | libération du minerai     | finesse P80, énergie, usure                       |
| Flottation                  | concentration Cu          | dosage réactifs, temps de résidence, récupération |
| Épaississement / filtration | concentré                 | teneur du concentré, humidité                     |
| Gestion des résidus         | rejets                    | volume, recyclage d'eau, stabilité                |

La récupération dépend de la finesse, de la teneur d'alimentation, du type de minerai et du dosage.
Un broyage plus fin augmente la récupération mais consomme plus d'énergie et réduit le débit.

### 5.6 Infrastructures et utilités

- **Énergie** : réseau ou groupes diesel ; coût et facteur d'émission.
- **Eau** : pompage, bassin, recyclage, complément ; contrainte en saison sèche.
- **Pistes** : entretien par niveleuse/arrosoir, effet sur cycle et poussière.
- **Atelier et magasin** : pièces de rechange, temps de réparation.

### 5.7 Marché et finance

- Prix Cu et Au exogènes, processus à retour à la moyenne avec sauts ; le joueur est preneur de prix.
- Vente de concentré : payabilité, frais de traitement et de raffinage (TC/RC), humidité, pénalités.
- CAPEX (équipements, usine, digue), OPEX (main-d'œuvre, carburant, énergie, réactifs,
  maintenance), royalties, taxes, AISC, trésorerie, ligne de crédit, NPV à 8 %.

### 5.8 Parties prenantes

- **Régulateur** : permis, inspections, sanctions, seuils d'émission et de sécurité.
- **Communauté** : emploi local, plaintes (bruit, poussière, eau), acceptabilité, blocages.
- **Actionnaires** : attendent un retour ; peuvent couper le financement si la trésorerie plonge.

## 6. Processus

### P1 - Prospection et estimation des réserves

1. Choix des cibles de forage sur la grille.
2. Forage (coût, durée, mètre).
3. Mise à jour de l'estimation et de la classification.
4. Calcul des réserves au cut-off courant.
5. Décision : poursuivre l'exploration ou engager la mine.

### P2 - Planification minière

1. Séquence d'extraction par gradin (respect de la pente et de la rampe).
2. Choix du cut-off et de la destination (usine, stock, verse).
3. Plan de tir par zone.
4. Dimensionnement du parc d'engins.

### P3 - Forage, tir, chargement, transport

1. Forage du bloc selon le plan.
2. Tir : consommation d'explosif, fragmentation, vibrations, poussière.
3. Chargement : pelle alimente les tombereaux.
4. Transport : cycle complet, carburant, usure, attente.
5. Déversement : usine, stock ou verse.

### P4 - Traitement

1. Alimentation mélangée (stock + flux direct).
2. Concassage puis broyage à la finesse choisie.
3. Flottation : récupération et teneur du concentré.
4. Rejets vers le parc à résidus, eau recyclée.

### P5 - Stockage, expédition, vente

1. Stockage de concentré (capacité limitée).
2. Contrats de vente ou marché au comptant.
3. Logistique d'expédition.
4. Encaissement, royalties, taxes.

### P6 - Maintenance

1. Préventive selon les heures de service.
2. Corrective après panne (temps d'arrêt, pièces).
3. Arbitrage : maintenir la production ou arrêter pour entretenir.

### P7 - Réhabilitation et fermeture

1. Réhabilitation progressive des zones épuisées.
2. Gestion des stériles générateurs d'acide (DAC).
3. Stabilisation finale de la digue et couverture.
4. Fermeture, mainlevée de caution, usage post-mine.

## 7. Boucle de simulation

Un tick = un jour. Ordre fixe, documenté et testé :

```text
1.  Marché            prix Cu/Au, demande, contrats
2.  Météo             saison, pluie, vent (poussière)
3.  Personnel         présence, fatigue, grève éventuelle
4.  Engins            pannes, réparations, maintenance planifiée
5.  Plan minier       blocs autorisés, séquence, cut-off appliqué
6.  Forage / tir      fragmentation, vibrations, consommation
7.  Chargement        débit pelle, dilution, pertes
8.  Transport         cycles, files d'attente, carburant, usure
9.  Stock / usine     alimentation, broyage, récupération, concentré
10. Vente             expédition, revenus, TC/RC
11. Coût / trésorerie CAPEX, OPEX, royalties, taxes, crédit
12. Sécurité          exposition, incidents, LTIFR
13. Environnement     émissions, eau, résidus, DAC
14. Social            plaintes, acceptabilité, permis
15. Aléas             événements seedés
16. Indicateurs       KPI, score intermédiaire, conditions de fin
```

Chaque étape est une fonction pure ; l'ordre est fixe pour garantir le déterminisme.

**Périmètre M2 :** seules les étapes 5 à 9 et la partie coûts de l'étape 11 sont actives. Les étapes
marché, météo, personnel, engins individuels, vente, sécurité, environnement, social et aléas restent
des no-op déclarés jusqu'à M3/M4. Le pipeline M2 est détaillé dans `docs/milestones/M2.md`.

## 8. Mécanismes de gestion clés

### 8.1 Teneur de coupure (cut-off grade)

Le joueur règle un seuil. Un bloc est envoyé à l'usine si sa valeur économique par tonne dépasse le
coût de traitement, sinon il part en verse (ou en stock si la teneur est proche du seuil).

```text
block_value = grade x recovery x price x payability
block_cost  = mining_cost + processing_cost + hauling_cost + royalties
mill_block  if block_value > block_cost
```

Conséquence : un cut-off bas remplit l'usine mais dilue la teneur ; un cut-off haut augmente la
teneur et la marge unitaire mais laisse du métal en place et accélère l'épuisement des zones riches.

### 8.2 Facteur d'appariement (match factor)

```text
match_factor = truck_capacity_per_hour / shovel_capacity_per_hour
```

- `MF < 1` : la pelle attend, le camion est surdimensionné.
- `MF ~ 1` : optimum théorique.
- `MF > 1` : les camions font la queue, la pelle est saturée.

Le jeu calcule un débit effectif avec pénalité de file d'attente. C'est une **approximation
analytique**, pas une simulation individu-centrée de chaque camion (voir H6).

### 8.3 Maintenance

- Usure fonction des heures et des conditions (abrasivité, poussière).
- Fiabilité : taux de panne croissant avec l'usure (loi de type Weibull simplifiée).
- Préventive planifiée : coût et immobilisation maîtrisés, disponibilité préservée.
- Corrective : arrêt non planifié, coût de réparation supérieur, risque de cascade.

### 8.4 Sécurité

```text
risque_incident = base_activite x exposition x (1 - formation) x (1 - inspection) x facteur_fatigue
```

Gravité tirée parmi : presque-accident, soin, arrêt de travail, accident grave, fatalité.
Le LTIFR est calculé sur 200 000 heures travaillées. Les incidents déclenchent enquête, sanction
possible, baisse de moral et hausse de la surveillance.

### 8.5 Environnement

- **Émissions** : carburant diesel (facteur kgCO2/L), électricité (facteur réseau), explosifs.
- **Eau** : consommation par tonne traitée, taux de recyclage, qualité des rejets.
- **Stériles et DAC** : les stériles sulfureux génèrent de l'acidité avec le temps ; couvrir et
  revégétaliser réduit le risque, sinon passif de long terme.
- **Parc à résidus** : volume, revanche, stabilité ; une digue mal gérée peut rompre (fin de partie).
- **Poussière** : liée au transport et au tir ; arrosage des pistes = coût eau + carburant.

### 8.6 Social et permis

- L'acceptabilité progresse avec l'emploi local, la transparence et les compensations ; elle baisse
  avec les plaintes, la poussière, les accidents et les expropriations.
- Le régulateur délivre et retire les permis selon des seuils de conformité.
- Une communauté hostile peut bloquer l'accès au site (arrêt de production).

## 9. Hypothèses et simplifications

| #   | Hypothèses                                                                      | Justification                                          | Impact                                                    |
| --- | ------------------------------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| H1  | Modèle 2.5D en colonnes, pas de 3D complète                                     | lisibilité 2D, performance, suffisant pour les gradins | pas de géométrie complexe de veine                        |
| H2  | Un métal principal (Cu) + un sous-produit (Au)                                  | se concentre sur les arbitrages majeurs                | pas de polymétallique complet                             |
| H3  | Trois postes agrégés en un tick journalier                                      | évite la micro-gestion répétitive                      | pas de granularité horaire                                |
| H4  | Prix exogènes, joueur preneur de prix                                           | le joueur ne domine pas le marché                      | pas d'influence du joueur sur le cours                    |
| H5  | Pas d'inflation ni de change                                                    | simplifie la lecture économique                        | USD constant                                              |
| H6  | Logistique analytique (files d'attente), pas d'agents camions individuels       | performance et clarté                                  | animations seulement illustratives                        |
| H7  | Usine modélisée par étages et courbes                                           | évite une simulation physico-chimique                  | pas de chimie détaillée                                   |
| H8  | Bilan d'eau agrégé, pas de modèle hydrogéologique                               | hors périmètre pédagogique                             | pas de nappe ni de transport de polluant                  |
| H9  | Pas de marché du travail concurrentiel                                          | évite la sur-complexité RH                             | salaires et recrutement simplifiés                        |
| H10 | Pas de financement bancaire complexe                                            | une ligne de crédit suffit                             | pas de structure de dette                                 |
| H11 | Communauté et régulateur représentés par des jauges et des seuils               | lisibilité                                             | pas de négociation multi-parties                          |
| H12 | Pas de couche fantaisiste dans le score                                         | exigence de fidélité                                   | la couche « légende » reste optionnelle et hors score     |
| H13 | Un seul site, pas de portefeuille de mines                                      | périmètre du jeu                                       | pas de diversification                                    |
| H14 | Sauvegarde locale (navigateur), pas de compte en ligne                          | pas de backend, pas de secrets                         | pas de classement multijoueur                             |
| H15 | La géologie est générée par SGS simplifiée (2D, variogramme unique)             | coût de développement                                  | pas de modélisation 3D réaliste                           |
| H16 | La vérité géologique est dérivée de `(seed, geologyVersion)` et non sauvegardée | sauvegarde compacte et reproductible                   | coût de génération au chargement, générateur à versionner |
| H17 | En M2, les coûts techniques sont calculés mais `cashUsd` n'est pas modifié      | la trésorerie n'a de sens qu'avec prix et ventes (M4)  | pas de faillite ni de retour financier en M2              |
| H18 | Le parc d'engins est agrégé en M2 (pelles, camions)                             | suffisant pour le match factor                         | pas d'engin individuel, d'usure ni de panne avant M3      |
| H19 | La rampe est un corridor logique qui ne bloque pas les blocs en M2              | simplifie la planification et le rendu                 | géométrie de rampe non vérifiée bloc par bloc             |
| H20 | Deux classes de stock en M2 : basse teneur et tampon                            | lisibilité et bilan de masse                           | pas de ségrégation fine par type de minerai               |

## 10. Paramètres de calibration (provisoires)

Tous ces paramètres sont **des ordres de grandeur à vérifier et à sourcer en M2**. Ils vivront dans
`src/engine/config/balance/` avec unité et commentaire.

| Paramètre               | Valeur de départ | Unité             | Statut                                       |
| ----------------------- | ---------------- | ----------------- | -------------------------------------------- |
| Teneur moyenne Cu       | 0,45             | %                 | ordre de grandeur porphyre                   |
| Teneur Au               | 0,15             | g/t               | ordre de grandeur                            |
| Récupération Cu         | 88-92            | %                 | à calibrer                                   |
| Teneur concentré        | 25-30            | % Cu              | à calibrer                                   |
| Ratio stérile/minerai   | 3,5-5,5          | t/t               | dépend du cut-off (grille 64 x 64)           |
| Cut-off technique CuEq  | 0,20-0,40        | % CuEq            | calibration provisoire, à figer M2-3         |
| Facteur de crédit Au    | 0,8-0,9          | % CuEq par g/t Au | dérivé des prix placeholder M0, à figer M2-3 |
| Coût minage             | 2,5-4,0          | USD/t déplacée    | à sourcer                                    |
| Coût traitement         | 8-12             | USD/t alimentée   | à sourcer                                    |
| Prix Cu long terme      | 9 000            | USD/t             | **placeholder**, pas une prévision           |
| Prix Au long terme      | 2 400            | USD/oz            | **placeholder**, pas une prévision           |
| Facteur CO2 diesel      | 2,68             | kgCO2/L           | facteur usuel, à vérifier                    |
| Facteur CO2 électricité | 0,4              | kgCO2/kWh         | dépend du mix, à paramétrer                  |
| Eau par tonne traitée   | 0,5-1,0          | m3/t              | à calibrer                                   |
| LTIFR plafond           | 8,0              | /200 000 h        | seuil de notation, pas une norme             |
| Taux d'actualisation    | 8                | %/an              | convention de projet                         |

## 11. Questions ouvertes (à trancher avant M2/M4)

1. **Granularité du plan de tir** : un plan par bloc ou un plan par zone de 3 x 3 blocs ? M2 retient
   une fragmentation agrégée par bloc ; le détail est renvoyé à M3/M5.
2. **Stockage** : deux classes retenues en M2 (basse teneur, tampon). L'extension à 3-5 classes est
   renvoyée à M4/M5 selon le besoin de blending et d'ergonomie.
3. **Contrats de vente** : marché au comptant uniquement, ou contrats à terme avec pénalités ?
4. **Financement** : ligne de crédit simple ou augmentation de capital avec dilution ?
5. **Communauté** : jauges abstraites ou événements narratifs nominatifs ?
6. **Réhabilitation** : obligatoire progressivement ou seulement à la fermeture ?
7. **Niveau de détail du parc à résidus** : une jauge de risque ou une géométrie simplifiée ?
8. **Mode difficile** : est-ce que certains aléas sont scriptés plutôt qu'aléatoires ?

## 12. Hors périmètre assumé

- Mine souterraine (galeries, puits, ventilation).
- Modélisation 3D complète et géostatistique avancée.
- Traitement hydrométallurgique détaillé, fonderie sur site.
- Marché financier, hedging, structure de dette complexe.
- Multijoueur, compte en ligne, classement serveur.
- Couche fantaisiste dans le score officiel.

## 13. Glossaire FR / EN

| Français          | Anglais (code)                  | Définition courte                     |
| ----------------- | ------------------------------- | ------------------------------------- |
| Gisement          | deposit                         | corps minéralisé exploitable          |
| Teneur            | grade                           | concentration de métal                |
| Teneur de coupure | cut-off grade                   | seuil économique d'envoi à l'usine    |
| Gradin            | bench                           | niveau d'exploitation horizontal      |
| Stérile           | waste                           | roche non économique                  |
| Verse à stériles  | waste dump                      | zone de dépôt des stériles            |
| Parc à résidus    | tailings dam / facility         | stockage des rejets de l'usine        |
| Dilution          | dilution                        | mélange de stérile au minerai         |
| Récupération      | recovery                        | part du métal extraite au traitement  |
| Concentré         | concentrate                     | produit enrichi vendu                 |
| TC/RC             | treatment / refining charges    | frais de traitement et raffinage      |
| AISC              | all-in sustaining cost          | coût complet de maintien              |
| LTIFR             | lost time injury frequency rate | fréquence des accidents avec arrêt    |
| DAC               | acid rock drainage (ARD)        | drainage acide des stériles sulfureux |
| Réhabilitation    | reclamation / closure           | remise en état du site                |
| Caution           | closure bond                    | garantie financière de fermeture      |

## 14. Tranche jouable 3 h (décembre 2026) - hypothèses et simplifications

La tranche livrée est **autonome** et diverge volontairement de la cible M2+ (ADR-0010,
`docs/milestones/M2-tranche-jouable.md`). Toutes les valeurs ci-dessous sont des **calibrations
de jeu provisoires**, non sourcées (ordre de grandeur, à sourcer).

| Élément                | Valeur / règle                                                                                                                                                     | Hypothèse ou simplification                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Gisement               | 12 × 12 colonnes × 3 gradins, blocs de 10 000 t                                                                                                                    | vue 2D du gradin supérieur ; pas de pente ni de rampe                                                                             |
| Teneur Cu              | 0,08–0,85 % ; macro 2 × 2 (65 %) + détail (35 %)                                                                                                                   | RNG seedé, **pas de géostatistique** (ni SGS, ni krigeage, ni incertitude)                                                        |
| Cut-off                | jouable de 0,10 à 0,60 % Cu par pas de 0,05 ; défaut 0,30 % ; classes `<0,30`, `[0,30;0,45[`, `[0,45;0,60[`, `≥0,60`                                               | commande `SET_CUTOFF` ; les blocs déjà extraits ne changent pas ; le seuil route minerai/stérile, les classes restent géologiques |
| Extraction             | au clic, gradin supérieur d'abord, **3 blocs/jour max** (30 000 t/j)                                                                                               | compteur remis à zéro à chaque tick, 4ᵉ clic refusé par le moteur                                                                 |
| Extraction + transport | 4 USD/t forfaitaires (2,50 + 1,50)                                                                                                                                 | pas de flotte, de cycles ni de distance                                                                                           |
| Stock et usine         | stock unique ; traitement automatique 20 000 t/j, 9 USD/t, récupération 88 %, concentré 25 % Cu                                                                    | pas de classes de stock, ni de blending, ni de rendement variable                                                                 |
| Stériles et résidus    | stériles = blocs extraits sous le seuil courant (10 000 t/bloc) ; résidus = minerai traité − concentré produit                                                     | comptabilité matière simplifiée, sans parc à résidus ni qualité d'eau                                                             |
| Réhabilitation         | 4 USD/t de stériles accumulés, déduit du résultat net final                                                                                                        | charge financière différée, sans faillite rétroactive ; ne mesure pas l'impact réel                                               |
| Sécurité               | risque quotidien `0,04 × (blocs extraits du jour / 3) × (1 − réduction)` ; prévention 0 / 15 000 / 35 000 USD/j (réduction 0 / 40 % / 70 %) ; incident 200 000 USD | Bernoulli seedé sur le flux `safety` ; pas de fatalité ni de LTIFR ; prévention due chaque jour                                   |
| Frais fixes            | 50 000 USD/j                                                                                                                                                       | agrégés, sans CAPEX, royalties, impôts ni NPV                                                                                     |
| Marché                 | 9 000 USD/t ± 20 % par période de 30 jours                                                                                                                         | prix deterministe par flux `market`, pas de contrat ni d'actualisation                                                            |
| Vente                  | commande manuelle de tout le concentré ; payabilité 96,5 %, TC 100 USD/t                                                                                           | revenu = `Cu_concentré × 0,965 × prix − tonnes_concentré × 100`                                                                   |
| Panne usine            | 3 %/jour opérationnel, 2 jours d'arrêt, 300 000 USD de réparation                                                                                                  | Bernoulli seedé ; pas de maintenance préventive                                                                                   |
| Campagne et fins       | 120 jours, trésorerie initiale 8 000 000 USD ; fin à 120 jours ou faillite immédiate                                                                               | pas de ligne de crédit ni de délai de grâce                                                                                       |
| Score de démonstration | 4 composantes 35/20/25/20 ; activité = `clamp01(blocs extraits / 60)`                                                                                              | non officiel ; formule et seuils dans `docs/scoring.md` §11 (calibration provisoire)                                              |
| Sauvegarde             | schéma 5 ; migrations non destructives `v1 → v5`                                                                                                                   | grandeurs absentes initialisées à 0 (historique non reconstituable), limite documentée                                            |
| Pipeline               | `incidents → safety → operations → clock`                                                                                                                          | ordre fixe et testé, sans météo ni personnel                                                                                      |

Le sous-produit Au, le score officiel à 5 piliers et les mécanismes M2+ (géostatistique, pente et
rampe, flotte, etc.) restent hors de cette tranche (voir `docs/scoring.md` section 11 et
`docs/adr/0011-demo-score-four-components.md`).
