# CineTerra

App web de découverte de films du monde : carte, filtres, fiches avec fun facts, mini-leçons et passeport. Interface en français et en espagnol, pensée d'abord pour mobile.

## Stack
- React + Vite + TypeScript, sans routeur (navigation par hash : `#explorer`, `#apprendre`, `#passeport`, `#film-<id>`).
- Pas de base de données : les films sont dans `public/data/films.json`. Le passeport est dans localStorage (`cineterra.v1`). Supabase pourra venir plus tard pour les comptes.
- Hébergement : GitHub Pages (`.github/workflows/pages.yml`), à https://olivierqc1.github.io/cineterra/. Pas Vercel : Olivier y est limité en déploiements. Garder `base: './'` et des chemins relatifs.

## Données
- `scripts/update-films.mjs`, lancé chaque lundi par GitHub Actions (ou à la main), interroge TMDB et OMDb.
- Les clés sont des secrets GitHub : `TMDB_TOKEN`, et `OMDB_KEY`. Ne jamais les mettre dans `src/` ni dans une variable `VITE_*`.
- Ajouter un pays : une ligne dans `config/countries.json`, plus son point dans `dots` de `src/data/map.json`.
- Le minimum de votes varie selon le pays, sinon les petits pays disparaissent.

- Prix (`config/awards.json`) : gagnants et nommés viennent de Wikidata. Un film primé ou nommé passe avec 6,5 sur IMDb et moitié moins de votes. Chaque prix est toujours affiché avec son explication, en français et en espagnol.
- `data/ecartes.json` : films déjà examinés et refusés, revus après 120 jours. Ça économise la limite OMDb.

## Règles
- Aucun service payant : ne pas ajouter d'appel à une API d'IA (Claude ou autre). Olivier ne veut rien payer.
- Aucun fun fact sans source. Les 20 premiers films ont des textes écrits d'après Wikipédia ; les suivants reçoivent des faits de Wikidata.
- Toute l'app existe en français et en espagnol. Interface : `t('français', 'español')` de `src/i18n.ts` ; fiches : champ `es` de chaque film ; leçons : bloc `ES` de `src/data/lessons.ts`. Tout nouveau texte doit avoir ses deux versions.
- Les films vus sont masqués par défaut dans Explorer.
- Pas de spoilers. Pas de scraping de Letterboxd : un lien suffit.
- Garder l'attribution TMDB, OMDb, Wikipédia et Wikidata en pied de page.

## Travail
- Travailler sur une branche et ouvrir une PR ; Olivier la fusionne.
- Avant la PR : `npm test && npm run build`.
