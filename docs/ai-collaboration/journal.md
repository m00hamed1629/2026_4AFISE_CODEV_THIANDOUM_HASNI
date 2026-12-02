# Journal de co-développement

Ce journal trace les sessions de travail avec l'agent IA : objectif, prompts clés, production de
l'IA, décisions humaines, erreurs détectées et leçons. Il est mis à jour à chaque session.

---

## Session 01 - 2026-12-02 - M0 : cadrage

### Objectif

Poser le modèle de domaine, le score, l'architecture et le socle du dépôt, sans écrire de logique
de jeu. Obtenir une validation humaine avant toute création de fichier.

### Prompts clés

1. **Brief initial** : rôle de binôme, sujet (serious game minier 2D), contraintes (Docker,
   framework JS exclusif, score, `AGENTS.md`, absence de traces d'autres harnais, rapport, dépôt
   propre), méthode par milestones, exigences de traçabilité.
2. **Question de cadrage** posée par l'IA : taille d'équipe, framework, type de mine, complexité,
   temps disponible.
3. **Consolidation** : l'IA propose une spécification M0 v1.0 et demande un GO explicite avec trois
   derniers arbitrages (minerai, Docker, couche fantaisiste).
4. **GO** : « GO - Cu-Au, Docker j'installe, fantaisie OFF ».

### Production de l'IA

- Proposition de modèle de domaine : modèle de blocs 2.5D, SGS, classification des ressources,
  contrainte de pente, rampe, match factor, usine par étages, sécurité, environnement, social.
- Système de score à 5 piliers et plafonds.
- Architecture en couches et arborescence.
- 5 questions de cadrage, puis spécification consolidée.
- Après GO : dépôt, documentation, ADR, milestones, socle Vue/Vite/TS, Docker, CI, journal.

### Décisions humaines

| Sujet      | Décision                                                      |
| ---------- | ------------------------------------------------------------- |
| Équipe     | binôme                                                        |
| Framework  | Vue 3 + Vite + TypeScript                                     |
| Mine       | ciel ouvert                                                   |
| Complexité | tycoon 45-90 min                                              |
| Temps      | 3-5 semaines, 10-15 h/semaine                                 |
| Minerai    | Cu-Au (porphyre)                                              |
| Docker     | installé par l'humain, validation du `compose up` à sa charge |
| Fantaisie  | désactivée par défaut, hors score                             |

### Ce que l'humain a accepté, corrigé ou rejeté

- Accepté : les recommandations de cadrage (Vue, ciel ouvert, tycoon) et le modèle proposé.
- Corrigé : rien de majeur à ce stade ; les trois arbitrages ont été tranchés en faveur des
  recommandations, avec Docker à la charge de l'humain.
- Rejeté : la couche fantaisiste dans le score officiel (elle reste optionnelle et hors score).

### Erreurs de l'IA détectées

1. **`baseUrl` dépréciée** : le premier `tsconfig.json` utilisait `baseUrl`, rejeté par TypeScript 6
   (`TS5101`). Corrigé en utilisant `paths` sans `baseUrl`, puis `typecheck` relancé avec succès.
2. **Versions non anticipées** : npm a installé TypeScript 6, ESLint 10, Vite 8 et Vitest 5, plus
   récents que les versions habituellement citées dans les tutoriels. La configuration a été
   validée par l'exécution réelle, pas par supposition.
3. **Docker non vérifiable localement** : l'IA a signalé l'absence de Docker au lieu de prétendre
   avoir testé le conteneur. Le build Docker reste à valider (humain + CI).

### Limites et points fragiles

- Le test M0 est volontairement minimal (contrat de version) : il valide le harnais, pas la
  simulation.
- Les paramètres de domaine sont des ordres de grandeur non sourcés ; le sourcing est planifié en
  M2.
- Le nom FILON est provisoire.

### Leçons apprises

- Vérifier la chaîne d'outils dès le premier jour plutôt que supposer des versions.
- Écrire la documentation avant le code force à expliciter les hypothèses et évite les décisions
  implicites.
- Un GO explicite avec trois arbitrages cibles est plus efficace qu'une longue liste de questions.

### Suivi

- Prochaine session : validation humaine de M0, puis PLAN de M1 (aucun code avant GO).
