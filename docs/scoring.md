# Système de score - FILON

> Statut : validé en M0 (2026-12-02). Les seuils sont des **paramètres de calibration** : ils
> traduisent des choix de conception, pas des normes officielles.

## 1. Principes

1. **Multicritère** : une mine n'est réussie que si elle est rentable, sûre, acceptable et fermée
   correctement. Un seul pilier ne doit pas pouvoir porter la note.
2. **Mesure, pas achat** : chaque pilier est calculé à partir de KPI observés (LTIFR, émissions,
   NPV...). On ne peut pas acheter de points.
3. **Plafonds durs** : certaines défaillances (fatalité, rupture de digue, retrait de permis)
   écrasent le score, quelle que soit la performance économique.
4. **Déterministe** : le score ne contient aucun aléa ; il est une fonction pure de l'état final.
5. **Lisible** : le joueur voit le détail par pilier et comprend pourquoi il perd des points.

## 2. Formule

```text
Score = 1000 x ( 0,30 x Econ + 0,25 x Safety + 0,20 x Env + 0,15 x Prod + 0,10 x Legacy ) x M
```

- chaque pilier est dans `[0, 1]` ;
- `M` est un multiplicateur de plafond (`0` à `1`), appliqué après la somme ;
- le résultat est arrondi à l'entier.

### Pondérations et justification

| Pilier     | Poids | Pourquoi ce poids                                                                                                                                                                 |
| ---------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Econ**   | 30 %  | Sans viabilité, il n'y a pas de mine. C'est le critère premier du métier et celui que le joueur apprend à maîtriser.                                                              |
| **Safety** | 25 %  | La sécurité est non négociable dans le secteur ; elle structure la licence d'exploiter et l'éthique du jeu. Poids élevé mais < Econ pour éviter qu'une mine sûre et ruinée gagne. |
| **Env**    | 20 %  | Condition du permis, du passif de long terme et de l'acceptabilité. Monte à 20 % car c'est le pilier le plus souvent négligé dans les jeux de gestion.                            |
| **Prod**   | 15 %  | La performance technique est un **moyen** au service de l'économie. Un poids plus élevé compterait deux fois la même réussite.                                                    |
| **Legacy** | 10 %  | Responsabilité spécifique d'une ressource non renouvelable. Poids modéré car évalué surtout en fin de partie, mais bloquant pour les meilleures notes.                            |

Somme = 100 %.

## 3. Normalisation

```text
clamp01(x)      = min(1, max(0, x))
ramp(x, lo, hi) = clamp01((x - lo) / (hi - lo))
```

Les bornes `lo`/`hi` sont dans `src/engine/config/balance/scoring.json` (M4) et documentées ici.

## 4. Détail des piliers

### 4.1 Econ (30 %)

```text
Econ = 0,70 x S_npv + 0,30 x S_cost

S_npv  = ramp(NPV, 0, NPV_ref)          # NPV calculée à 8 %/an
S_cost = 1 - ramp(AISC, AISC_low, AISC_high)
```

- `NPV` inclut CAPEX, OPEX, revenus, royalties, taxes et coût de fermeture.
- `NPV_ref` = NPV du cas de référence de l'étude de faisabilité (scénario témoin).
- `AISC_low` / `AISC_high` = bornes de référence du scénario (USD/t de métal payable).
- Une NPV négative donne `S_npv = 0` (pas de score négatif).

### 4.2 Safety (25 %)

```text
Safety = 0,60 x S_lti + 0,25 x S_sev + 0,15 x S_comp

LTIFR   = (accidents avec arrêt x 200 000) / heures travaillées
S_lti   = 1 - ramp(LTIFR, 0, LTIFR_cap)          # LTIFR_cap = 8,0 (calibration)
S_sev   = 1 - ramp(severityIndex, 0, SEV_CAP)    # gravité pondérée des incidents
S_comp  = inspections conformes / inspections totales
```

- `severityIndex` pondère les incidents : presque-accident 0,1 ; soin 1 ; arrêt 3 ; grave 8 ;
  fatalité 25, ramené pour 200 000 heures.
- `SEV_CAP = 12` (calibration).

### 4.3 Env (20 %)

```text
Env = 0,30 x S_co2 + 0,25 x S_water + 0,25 x S_tailings + 0,20 x S_rehab

S_co2      = 1 - ramp(carbonIntensity, CO2_LOW, CO2_HIGH)   # kgCO2e / t alimentée
S_water    = 1 - ramp(waterIntensity, WATER_LOW, WATER_HIGH) # m3 / t alimentée
S_tailings = 1 - tailingsRisk                                # 0 sur, 1 catastrophe
S_rehab    = surface réhabilitée / surface perturbée
```

- `tailingsRisk` agrégé revanche insuffisante, inspections manquées, pluie extrême, stabilité.
- `S_rehab` est plafonné à 1 et progresse avec la réhabilitation **progressive**.
- `CO2_LOW/HIGH` et `WATER_LOW/HIGH` : bornes de calibration par scénario.

### 4.4 Prod (15 %)

```text
Prod = 0,35 x S_rec + 0,25 x S_tp + 0,20 x S_dil + 0,20 x S_avail

S_rec   = ramp(copperRecovery, 0,75, 0,92)
S_tp    = ramp(throughput / nominalThroughput, 0,60, 1,00)
S_dil   = 1 - ramp(dilution, 0,05, 0,25)
S_avail = ramp(averageAvailability, 0,70, 0,92)
```

### 4.5 Legacy (10 %)

```text
Legacy = 0,40 x S_closure + 0,25 x S_bond + 0,20 x S_landuse + 0,15 x S_community

S_closure   = étapes de fermeture réalisées / étapes planifiées
S_bond      = 1 si la caution est couverte et mainlevée, sinon proportion
S_landuse   = 0 (site abandonné) / 0,5 (usage partiel) / 1 (usage valide)
S_community = acceptabilité finale (0 à 1)
```

## 5. Plafonds et fins de partie

| Événement                    | Effet                                                   |
| ---------------------------- | ------------------------------------------------------- |
| 1 fatalité                   | `M = 0,40` (score max 400) + drapeau **Safety Failure** |
| Rupture de digue à résidus   | `M = 0,30` (score max 300)                              |
| Retrait de permis            | fin de partie immédiate, score figé                     |
| Insolvabilité 30 jours       | fin de partie, score de liquidation                     |
| Fermeture anticipée déclarée | fin de partie, `Legacy` évalué sur l'état réel          |

Le drapeau **Safety Failure** est affiché sur l'écran de fin même si le score brut est élevé.

## 6. Fins de partie

1. **Nominale** : jour 2 190 atteint, ou réserves épuisées **et** fermeture validée.
2. **Faillite** : trésorerie négative et ligne de crédit épuisée pendant 30 jours consécutifs.
3. **Retrait de permis** : seuil de conformité franchi (sécurité ou environnement).
4. **Catastrophe** : rupture de digue avec victimes.
5. **Fermeture anticipée** : décision du joueur, évaluée sur la réhabilitation réelle.

Chaque fin produit un écran avec : score, note, détail par pilier, 3 moments clés (meilleure et
pire décision, événement marquant) et un conseil.

## 7. Affichage

- Note lettre : `A+ >= 850`, `A >= 750`, `B >= 650`, `C >= 550`, `D >= 450`, sinon `F`.
- Radar à 5 branches (Econ, Safety, Env, Prod, Legacy).
- Score intermédiaire visible en cours de partie, mais **les plafonds ne sont révélés qu'à la fin**
  (pour éviter le calcul opportuniste).
- Les KPI bruts restent consultables : le joueur doit pouvoir apprendre.

## 8. Calibration et tests

Trois scénarios de référence, rejoués à seed fixe, doivent produire des scores dans des plages
attendues :

| Scénario          | Comportement                                                | Attendu                 |
| ----------------- | ----------------------------------------------------------- | ----------------------- |
| `golden-safe`     | cut-off raisonnable, maintenance préventive, réhabilitation | > 750                   |
| `golden-reckless` | production maximale, sécurité négligée, rejets non gérés    | < 450, plafond probable |
| `golden-bankrupt` | surinvestissement, aucune vente                             | fin faillite, Econ ~ 0  |

Tests prévus en M4 : calcul des piliers, plafonds, déterminisme du score, non-régression des
scénarios.

## 9. Anti-optimisation

- Les piliers dérivent de KPI **mesurés**, pas d'achats.
- Les plafonds empêchent une mine mortellement dangereuse de gagner grâce à l'économie.
- `Env` et `Legacy` sont partiellement **différés** (réhabilitation, DAC, caution) : le joueur ne peut
  pas « nettoyer » en un tick.
- Le score intermédiaire est indicatif ; seul le score final fait foi.

## 10. Limites assumées

- Les pondérations sont un **jugement de valeur** argumenté, pas une vérité scientifique.
- `NPV_ref` et les bornes AISC dépendent du scénario de calibration : à documenter en M4.
- Le LTIFR est bruité sur de petits effectifs ; une correction de confiance pourra être ajoutée si
  nécessaire.
- Le score ne mesure pas la qualité de la démarche de planification, seulement ses conséquences.

## 11. Score de démonstration - tranche 3 h (non officiel)

La tranche jouable de décembre 2026 (ADR-0010, amendée par l'ADR-0011) n'implémente **pas** le
score à 5 piliers ci-dessus : aucun KPI complet Safety, Env, Prod ou Legacy du score officiel n'est
simulé. Elle utilise un **score de démonstration distinct**, affiché comme tel dans l'interface, et
calculé par `src/engine/domain/scoring.ts` :

```text
blocs_extraits  = somme(extractedByColumn)
activité        = clamp01(blocs_extraits / 60)
réhabilitation  = 4 USD × stériles_accumulés (t)
résultat_net    = trésorerie_finale − réhabilitation − 8 000 000 USD

Économie        = 0 si faillite, sinon clamp01(résultat_net / 40 000 000 USD)
Exploitation    = activité × (0 si Cu_extrait = 0, sinon clamp01(Cu_vendu / Cu_extrait))
Sécurité        = activité × (1 − ramp(incidents × 100 / blocs_extraits ; 0 ; 2))
intensité       = (stériles + résidus_usine) / Cu_vendu      [t/t]
Environnement   = 0 si Cu_vendu = 0, sinon activité × (1 − ramp(intensité ; 150 ; 400))
Score_démo      = arrondi(1000 × (0,35 × Économie + 0,20 × Exploitation
                                   + 0,25 × Sécurité + 0,20 × Environnement))
```

où `ramp(x ; a ; b) = 0` si `x <= a`, `1` si `x >= b`, `(x − a)/(b − a)` sinon ; `clamp01` borne
entre 0 et 1.

- **Toutes les valeurs ci-dessus sont des calibrations de jeu provisoires, non sourcées** :
  objectif `40 000 000 USD`, coût de réhabilitation `4 USD/t de stériles`, référence d'activité
  `60 blocs`, seuils environnement `150 t/t` (score plein) et `400 t/t` (score nul), seuils sécurité
  `0` à `2 incidents / 100 blocs`, pondérations `35 / 20 / 25 / 20 %`. Elles ont été fixées avant
  les scénarios et **non ajustées** pour les faire passer.
- `stériles` = blocs extraits sous le seuil de coupure courant (10 000 t/bloc) ; `résidus_usine` =
  `minerai_traité − concentré_produit` (t). Le coût de réhabilitation est une charge financière
  déduite du résultat net final **sans faillite rétroactive** ; il n'est pas le KPI Environnement.
- **Sauvegarde** : schéma `5`. La chaîne de migrations non destructives `v1 → v2 → v3 → v4 → v5`
  est conservée : `cutoffGradePct` reçoit le défaut `0,30 %` (v3), puis `wasteTonnes`,
  `tailingsTonnes`, `incidentCount` et `safetyBudgetLevel` sont initialisés à `0` (v4/v5). En cas de
  charge antérieure, l'historique n'étant pas reconstituable, cette initialisation à `0` est une
  **limite documentée** (voir `docs/domain-model.md` §14).
- Le score dépend uniquement de KPI mesurés : aucune commande n'achète de points.
- Tests associés : `src/tests/unit/scoring.spec.ts`, `src/tests/unit/closure.spec.ts`,
  `src/tests/unit/safety.spec.ts` et `src/tests/scenarios/playable-scenario.spec.ts`
  (séparation prudent/naïf sur les seeds 42 et 7, et vérification qu'un seuil à `0,10 %` sans
  sélection ne maximise pas le score Environnement).
- **Séparation prudent/naïf mesurée** sur 120 jours (scores bruts des scénarios, aucun paramètre
  ajusté) : seed 42 `940` contre `764`, soit un écart de `176 ≥ 150` ; seed 7 `938` contre `840`,
  soit un écart de `98`. Le critère demandé pour la seed 7 était `≥ 100` : il est **manqué de
  2 points**. Les paramètres de score n'ont pas été modifiés pour le corriger. Le test de scénario
  vérifie un plancher explicite de `150` (seed 42) et `90` (seed 7) et journalise l'écart mesuré ;
  cet écart est documenté dans le journal (`docs/ai-collaboration/journal.md`, session 08).
- **Le score officiel du projet reste la formule à 5 piliers des sections 1 à 10.**
