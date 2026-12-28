# Changelog

Toutes les évolutions notables de FILON sont documentées ici.
Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Tranche jouable 3 h (ADR-0010, étendue par l'ADR-0011, `docs/milestones/M2-tranche-jouable.md`) :
  - gisement déterministe 12 × 12 × 3 coloré par teneur Cu et gradin supérieur visible ;
  - commandes `EXTRACT_BLOCK` (limite 3 blocs/jour, code `EXTRACTION_LIMIT_REACHED`),
    `SELL_CONCENTRATE`, `ADVANCE_DAYS`, `SET_CUTOFF` et `SET_SAFETY_BUDGET` ;
  - transport/extraction forfaitaires, stock unique, usine 20 000 t/j, prix Cu périodique,
    pannes seedées, frais fixes, fin à 120 jours ou faillite immédiate ;
  - seuil de coupure jouable de 0,10 à 0,60 % Cu par pas de 0,05 % (défaut 0,30 %), routant
    minerai/stérile sans reclasser les blocs déjà extraits ;
  - comptage des stériles et résidus d'usine, coût de réhabilitation 4 USD/t de stériles déduit du
    résultat net final sans faillite rétroactive ;
  - prévention sécurité 0/1/2 (0, 15 000, 35 000 USD/j), risque d'incident seedé proportionnel au
    rythme d'extraction (max 4 %/j sans prévention) et coût d'incident 200 000 USD ;
  - score de démonstration non officiel à 4 composantes (ADR-0011) : Économie 35 %, Exploitation
    20 %, Sécurité 25 %, Environnement 20 %, pondérées par l'activité ;
  - maintenance préventive d'usine (ADR-0012, M3 partiel) : option binaire
    `SET_PREVENTIVE_MAINTENANCE` (désactivée par défaut), coût `20 000 USD/j` et réduction de `65 %`
    de la probabilité de panne (`3 %/j` → `1,05 %/j`), sélecteur et affichage dans l'interface ;
  - sélecteurs HUD/carte/opérations, carte Canvas cliquable, légende, contrôles cut-off, prévention
    et maintenance préventive, panneau d'exploitation, détail du score à 4 composantes et
    explications, écran de fin ;
  - redevance de `3 %` prélevée sur le chiffre d'affaires brut de chaque vente de concentré
    (`royaltyRate`, `royaltyUsd` dans `SaleQuote`, ligne HUD « Redevance sur ventes » et aide) ;
  - carte terrain explorable (fosse, usine, bureau, verse, pistes) avec mineur piloté aux flèches
    et touche Entrée pour extraire ou vendre près de l'usine ;
  - panneau d'aide repliable « Aide et règles du jeu » (but, contrôles, cut-off, prévention,
    maintenance, redevance, score) ;
  - tutoriel de démarrage en 4 étapes (se déplacer, extraire, avancer le temps, vendre) avec
    boutons « Suivant » et « Passer » ;
  - 104 tests pour la tranche et la maintenance préventive (16 fichiers), dont scénarios
    prudent/naïf/idle et tests de séparation (seed 42 : écart 176 ≥ 150 ; seed 7 : écart 100 après
    redevance, garde-fou de test `minGap` conservé à 90, paramètres de score non ajustés),
    maintenance préventive (6 tests dans `maintenance.spec.ts`, migration v5 → v6 et champ invalide
    dans `save.spec.ts`) et redevance dans `market.spec.ts`.

### Changed

- Schéma de sauvegarde 6 (`STORAGE_KEY = 'filon.save.v2'` inchangé) : chaîne de migrations non
  destructives `v1 → v6` (ADR-0008, ADR-0011, ADR-0012), `engineVersion = 0.4.0`,
  prix Cu périodique et vente nette de la redevance de 3 % (scénario seed 7 naïf : 838 au lieu de
  840, écart prudent − naïf porté à 100) ;
  `geologyVersion = 1`, campagne 120 jours, trésorerie initiale 8 M USD ; les grandeurs absentes
  des anciennes sauvegardes sont initialisées par défaut (`0,30 %` pour le cut-off, `0` pour
  stériles, résidus, incidents et prévention, `false` pour la maintenance préventive en v6),
  limite documentée.
- Remplacement du rendu Canvas de debug 48 × 48 (`debug-grid.ts`, supprimé) par `mine-map.ts`.

### Fixed

- Messages d'erreur de commande traduits en français dans l'interface et accord « panne / pannes ».

## [0.2.0] - 2026-12-08

### Added

- M1 : RNG seedé par flux, hash canonique, calendrier grégorien déterministe.
- M1 : état minimal, tick pur, pipeline de systèmes, commande `ADVANCE_DAYS`, sélecteurs mémoïsés.
- M1 : sauvegarde versionnée avec export/import JSON et refus des versions inconnues.
- M1 : HUD avec pause/vitesse/avance rapide, persistance locale et grille Canvas 48×48.
- M1 : 43 nouveaux tests (45 au total) dont un scénario de déterminisme sur 1 000 ticks.
- M1 : Pinia 3.0.4 (état UI, imposé par `AGENTS.md` à partir de M1).

### Changed

- M1 : validation de sauvegarde renforcée (types, finitude des nombres, cohérence de version,
  seeds négatifs refusés) et état restauré reconstruit à partir des champs validés.
- M1 : sérialisation canonique unifiée pour l'export et `localStorage` ; les sauvegardes v1
  existantes restent lisibles.

### Fixed

- M1 : erreurs `localStorage` et de lecture d'un fichier importé remontées explicitement dans
  l'interface, sans crash.

## [0.1.0] - 2026-12-02

### Added

- Cadrage M0 : modèle de domaine, système de score, architecture et arborescence.
- Documentation : `domain-model.md`, `scoring.md`, `architecture.md`.
- Six ADR fondateurs (stack, simulation client, modèle de bloc, déterminisme, rendu, score).
- Spécifications des milestones M0 à M6.
- Journal de co-développement et gabarits de prompts.
- `AGENTS.md` : contrat de collaboration et Definition of Done.
- Socle Vue 3 + Vite + TypeScript strict avec page de vérification M0.
- Build Docker multi-étapes (Node + nginx), `docker-compose.yml`, healthcheck.
- CI GitHub Actions : lint, typecheck, tests, build, image Docker.
- Premier test unitaire du contrat de version du moteur.
