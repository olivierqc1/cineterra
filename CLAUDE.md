# CineTerra

App web de découverte de films du monde : carte, filtres, fiches avec fun facts, mini-leçons et passeport. Interface en français et en espagnol, pensée d'abord pour mobile.

## Stack
- React + Vite + TypeScript, sans routeur (navigation par hash : `#explorer`, `#apprendre`, `#passeport`, `#film-<id>`).
- Pas de base de données : les films sont dans `public/data/films.json`. Le passeport est dans localStorage (`cineterra.v1`). Supabase pourra venir plus tard pour les comptes.
- Hébergement : GitHub Pages (`.github/workflows/pages.yml`), à https://olivierqc1.github.io/cineterra/. Pas Vercel : Olivier y est limité en déploiements. Garder `base: './'` et des chemins relatifs.

## Données
- `scripts/update-films.mjs`, lancé chaque lundi par GitHub Actions (ou à la main), interroge TMDB et OMDb.
- Les clés sont des secrets GitHub : `TMDB_TOKEN`, et `OMDB_KEY`. Ne jamais les mettre dans `src/` ni dans une variable `VITE_*`.
- Cinémas régionaux (`config/cultures.json`) : Québec, Bollywood, cinéma catalan… Le tri se fait par langue originale (`lang`) et premier pays d'origine. Chaque distinction garde son explication en français et en espagnol, avec une source. Ajouter un point (`at`) demande de relancer `make-map.mjs`.
- Pays sans film : jusqu'à 3 « découvertes » (moins de 100 votes IMDb), toujours signalées comme telles.
- La carte couvre 199 pays. `config/countries.json` et `src/data/map.json` sont générés par `scripts/make-map.mjs` : ne pas les modifier à la main.
- Les notes IMDb viennent du fichier public d'IMDb (usage non commercial) ; OMDb sert surtout pour Rotten Tomatoes, limité à 1000 appels par jour.
- Un pays avec peu de bons films est complété jusqu'à 10 avec ses meilleurs, à partir de 6 sur IMDb (`pickBest`).
- Coproductions : `countries` liste tous les pays d'un film, le principal en premier (pays du premier producteur). Les erreurs se corrigent dans `main` de `config/cultures.json`.
- À chaque mise à jour, un film passé sous 6 sur IMDb (et sous 80 % sur Rotten Tomatoes) est retiré (`keeps`).
- Le minimum de votes varie selon le pays, sinon les petits pays disparaissent.

- Prix (`config/awards.json`) : gagnants et nommés viennent de Wikidata. Un film primé ou nommé passe avec 6,5 sur IMDb et moitié moins de votes. Chaque prix est toujours affiché avec son explication, en français et en espagnol.
- `data/ecartes.json` : films déjà examinés et refusés, revus après 120 jours. Ça économise la limite OMDb.

- Suggestions (`src/taste.ts`, page « Pour toi ») : notes de 1 à 10 dans `cineterra.v1`, similarité entre films (style, pays, cinéma régional, époque, équipe), tout dans le navigateur.
- Incontournables : 5 meilleurs films par pays ou cinéma régional (note pondérée par les votes) et grands prix à 7,3 et plus. C'est la vue par défaut d'Explorer.

- Temps maximum (`src/MaxTime.tsx`) : un seul réglage partagé par Explorer, Pour toi et la wishlist. « Surprends-moi » propose 3 films.
- Wishlist (`#wishlist`) : champ `later` de `cineterra.v1`. Cœur sur chaque affiche et dans l'en-tête.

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
