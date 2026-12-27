# CineTerra

App web de découverte de films du monde : carte, filtres, fiches avec fun facts, mini-leçons et passeport. Interface en français, pensée d'abord pour mobile.

## Stack
- React + Vite + TypeScript, sans routeur (navigation par hash : `#explorer`, `#apprendre`, `#passeport`, `#film-<id>`).
- Pas de base de données : les films sont dans `public/data/films.json`. Le passeport est dans localStorage (`cineterra.v1`). Supabase pourra venir plus tard pour les comptes.
- Hébergement prévu : Vercel, chaque push sur `main` redéploie.

## Données
- `scripts/update-films.mjs`, lancé chaque lundi par GitHub Actions (ou à la main), interroge TMDB et OMDb.
- Les clés sont des secrets GitHub : `TMDB_TOKEN`, `OMDB_KEY`, et `ANTHROPIC_API_KEY` (facultatif). Ne jamais les mettre dans `src/` ni dans une variable `VITE_*`.
- Ajouter un pays : une ligne dans `config/countries.json`, plus son point dans `dots` de `src/data/map.json`.
- Le minimum de votes varie selon le pays, sinon les petits pays disparaissent.

## Règles
- Aucun fun fact sans source. Le script rejette un fait si sa citation n'est pas dans l'article Wikipédia.
- L'IA reçoit seulement le texte de Wikipédia, jamais les données de TMDB.
- Pas de spoilers. Pas de scraping de Letterboxd : un lien suffit.
- Garder l'attribution TMDB, OMDb et Wikipédia en pied de page.

## Travail
- Travailler sur une branche et ouvrir une PR ; Olivier la fusionne.
- Avant la PR : `npm test && npm run build`.
