# Gabarit - revue de code et de modèle

À utiliser avant de demander la validation humaine d'un incrément.

---

## Périmètre de la revue

- Fichiers : ...
- Milestone : `Mx`
- Commit(s) : ...

## Vérification automatique

| Commande                    | Résultat |
| --------------------------- | -------- |
| `npm run lint`              | ...      |
| `npm run typecheck`         | ...      |
| `npm run test`              | ...      |
| `npm run build`             | ...      |
| `docker compose up --build` | ...      |

## Checklist

- [ ] Le moteur reste pur (pas de Vue, DOM, horloge, `Math.random`).
- [ ] Les nouveaux aléas passent par un flux RNG seedé.
- [ ] Aucun nombre magique : paramètres dans `config/` avec unité et hypothèse.
- [ ] Les fonctions de simulation sont pures et testées.
- [ ] Les cas limites sont couverts (division par zéro, listes vides, valeurs négatives).
- [ ] Les noms sont explicites et en anglais ; la doc en français.
- [ ] Aucun code mort, aucune dépendance inutilisée.
- [ ] La documentation et le journal sont à jour.

## Ce qui marche

...

## Ce qui est fragile

...

## Ce qui est simplifié ou non vérifié

...

## Décision demandée

Valider, corriger, ou rejeter avec motif.
