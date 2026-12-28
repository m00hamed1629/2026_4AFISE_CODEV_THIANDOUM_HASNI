# AGENTS.md - contrat de collaboration

Ce fichier est le point d'entrée de tout agent travaillant sur le dépôt. Il prime sur toute
habitude générique. En cas de doute ou de conflit avec une demande ponctuelle : demander, ne pas
deviner.

## 1. Le projet

**FILON** est un serious game de simulation et de gestion d'une exploitation minière **à ciel
ouvert** (porphyre cuprifère Cu-Au). Le joueur dirige une mine sur environ 6 ans : exploration,
planification, extraction, traitement, vente, sécurité, environnement, fermeture.

- Cadre : projet universitaire ENSIM 4A FISE, binôme, 3 à 5 semaines.
- Critère d'évaluation prioritaire : **qualité et traçabilité de la démarche de co-développement**,
  avant la beauté du produit.
- Le produit doit rester **fidèle au domaine minier** et **jouable** (session 45-90 min).

## 2. Stack imposée

| Élément          | Choix                                                                |
| ---------------- | -------------------------------------------------------------------- |
| Frontend         | Vue 3 (Composition API, `<script setup>`) + Vite + TypeScript strict |
| État UI          | Pinia (à partir de M1)                                               |
| Rendu de la mine | Canvas 2D, hors du graphe réactif Vue                                |
| Tests            | Vitest                                                               |
| Qualité          | ESLint (flat config) + Prettier                                      |
| Conteneur        | Docker multi-étapes (build Node) + nginx                             |
| CI               | GitHub Actions                                                       |

Aucune dépendance ne s'ajoute sans justification écrite dans un ADR ou dans le journal.

## 3. Commandes

```bash
npm ci              # installation reproductible
npm run dev         # serveur de développement (http://localhost:5173)
npm run build       # typecheck + build de production dans dist/
npm run preview     # prévisualisation du build
npm run lint        # ESLint, zéro warning toléré
npm run typecheck   # vue-tsc + tsc
npm run test        # Vitest, une passe
npm run test:watch  # Vitest en watch
npm run format      # Prettier
docker compose up --build   # application sur http://localhost:8080
```

## 4. Architecture - règles non négociables

1. **Sens des dépendances** : `ui -> engine`. Jamais `engine -> ui`.
2. Le moteur (`src/engine/`) est du **TypeScript pur** : pas de Vue, pas de DOM, pas de `window`,
   pas de `Date.now()`, pas de `Math.random()`.
3. **Déterminisme** : tout aléa passe par les flux RNG seedés. Même seed + mêmes commandes =
   même état final. C'est testé.
4. **Fonctions pures** : `applyTick(state, context)` et `applyCommand(state, command)` retournent un
   nouvel état ; pas de mutation partagée entre UI et moteur.
5. **Aucun nombre magique** : les paramètres de domaine vivent dans `src/engine/config/` avec une
   unité, une plage et l'hypothèse associée.
6. **La vue ne décide de rien** : elle affiche des sélecteurs et envoie des commandes.
7. **Pas de sur-ingénierie** : pas d'abstraction sans deux usages concrets, pas de dépendance pour
   un besoin supposé.

## 5. Conventions

- Réponses et documentation en **français** ; code, identifiants, noms de fichiers et commits en
  **anglais**.
- TypeScript strict : pas de `any` implicite, pas de `@ts-ignore` sans commentaire justificatif.
- Composants Vue en PascalCase, fichiers `kebab-case` pour le reste.
- Constantes en `SCREAMING_SNAKE_CASE`, types en `PascalCase`.
- Tests : `describe`/`it` en anglais, noms explicites, un scénario par test.
- Commits : **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`,
  `build:`, `ci:`). Un commit = un changement cohérent.

## 6. Règles de domaine

- Ne jamais présenter une hypothèse comme un fait. Toute simplification est listée dans
  `docs/domain-model.md` (section Hypothèses).
- Toute valeur numérique du domaine est une **valeur de calibration provisoire** tant qu'elle n'est
  pas sourcée (ouvrage, norme, rapport). Le commentaire doit dire d'où elle vient ou qu'elle reste
  à vérifier.
- Ne pas inventer de source, de norme ou de chiffre officiel. En cas de doute : écrire
  « ordre de grandeur, à sourcer ».
- Le score officiel ne dépend que de KPI mesurés, jamais d'achats directs de points.

## 7. Méthode de travail (par milestone)

1. **PLAN** : objectif, périmètre, hors-périmètre, questions ouvertes. Aucun code avant le « go »
   humain.
2. **SPEC** : mise à jour de `docs/milestones/Mx.md` avec critères d'acceptation.
3. **TESTS D'ABORD** pour la logique de simulation.
4. **Implémentation** par petits incréments, un commit par changement cohérent.
5. **REVUE** : relire le code, lancer lint + typecheck + tests + build, rendre compte
   honnêtement (ce qui marche, ce qui est fragile, ce qui est simplifié).
6. **VALIDATION HUMAINE** : attendre l'accord explicite.
7. **Clôture** : doc, journal, changelog, tag `vX`.

## 8. Périmètre et interdits

- **Interdit** : tout fichier propre à un autre harnais d'IA (par exemple `CLAUDE.md`, `.claude/`,
  `.cursor/`, `.windsurf/`). Aucune trace de ces outils dans le dépôt.
- **Interdit** : secrets, clés, identifiants, fichiers `.env` réels.
- **Interdit** : code mort, dépendance inutilisée, fichier de brouillon, capture non référencée.
- **Interdit** : fonctionnalité hors périmètre du milestone courant, même « facile ».
- **Interdit** : appel réseau au runtime du jeu (hors chargement des assets).
- Le dépôt doit rester propre : `git status` clair après chaque milestone.

## 9. Definition of Done (par incrément)

- [ ] Comportement implémenté et couvert par des tests pertinents.
- [ ] `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build` verts.
- [ ] Documentation mise à jour (`domain-model`, `scoring`, `architecture`, milestone, ADR si
      décision).
- [ ] `docs/ai-collaboration/journal.md` complet pour la session.
- [ ] Aucun secret, aucun fichier parasite, aucun code mort.
- [ ] Revue honnête rédigée (limites et fragilités incluses).
- [ ] Validation humaine explicite.
- [ ] Tag Git créé.

## 10. Carte de la documentation

| Fichier                            | Contenu                                                |
| ---------------------------------- | ------------------------------------------------------ |
| `docs/domain-model.md`             | Entités, processus, hypothèses, paramètres, glossaire  |
| `docs/scoring.md`                  | Formule du score, pondérations, fins de partie         |
| `docs/architecture.md`             | Couches, flux, déterminisme, rendu, tests, déploiement |
| `docs/adr/`                        | Décisions d'architecture                               |
| `docs/milestones/`                 | Spécification et critères d'acceptation par milestone  |
| `docs/ai-collaboration/journal.md` | Trace des sessions de co-développement                 |
| `docs/ai-collaboration/prompts/`   | Gabarits de prompts et de revue                        |

## 11. État courant

- Milestone : **M1 terminé et validé par l'humain le 2026-12-08**.
- Dernier tag : `v0.2` (M1 validé).
- M2-0 (cadrage documentaire) réalisé le 2026-12-08, **en attente de validation humaine**.
- Tranche verticale jouable 3 h livrée et étendue (cut-off, stériles/résidus/réhabilitation,
  sécurité, score de démonstration à 4 composantes, redevance de `3 %` sur les ventes, carte
  terrain explorable avec mineur clavier/flèches/Entrée, panneau d'aide repliable, schéma `6`,
  `engineVersion = 0.4.0`) ; **en attente de validation humaine**. Voir
  `docs/milestones/M2-tranche-jouable.md`, `docs/adr/0010-tranche-jouable-3h.md` et
  `docs/adr/0011-demo-score-four-components.md`.
- M3 **partiel** : maintenance préventive d'usine livrée (commande `SET_PREVENTIVE_MAINTENANCE`,
  `20 000 USD/j`, réduction de `65 %` de la probabilité de panne, schéma `6`, `engineVersion = 0.4.0`,
  migration `v5 → v6`, ADR-0012 ; commit `7290c97`, fusion `dd489d4`). Le reste de M3 (personnel,
  engins/usure, aléas, sécurité avancée, rendu) n'est pas fait ; voir `docs/milestones/M3.md`.
  Aucun tag `v0.4` créé.
- M4 **partiel** : prix Cu périodique, vente (payabilité, TC, redevance `3 %`), coûts, trésorerie,
  faillite/120 jours, score de démonstration à 4 composantes ; NPV/AISC, Au, score officiel à
  5 piliers, plafonds et autres fins de partie non faits ; voir `docs/milestones/M4.md`.
- M5 **partiel** : carte terrain, contrôles clavier/clic, HUD, sélecteurs, sauvegarde/import,
  panneau d'aide repliable et écran de fin ; tutoriel, accessibilité, niveaux de difficulté et
  tests UI automatisés non faits ; voir `docs/milestones/M5.md`.
- M6 **partiel** : rapport HTML/PDF avec lien vidéo, documentation, 16 fichiers / 104 tests verts,
  Docker et CI présents ; vérification vidéo/Docker sur machine propre, CI sur `main` et tag `v1.0`
  non finalisés ; voir `docs/milestones/M6.md`. Aucun tag au-delà de `v0.2`.
- Prochain milestone : **M2-1 (noyau géologique de la cible 64 × 64 × 8) - aucun code avant
  validation de M2-0 et GO explicite** ; la tranche 3 h est autonome et ne préjuge pas de M2+.
