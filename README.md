# CineTerra

Découvre des films du monde entier, avec leurs notes et les secrets de leur tournage.

## Mise en route
1. Créer un jeton TMDB (« API Read Access Token ») et une clé OMDb.
2. Dans GitHub : Settings → Secrets and variables → Actions, ajouter `TMDB_TOKEN` et `OMDB_KEY`.
3. Facultatif et payant à l'usage : `ANTHROPIC_API_KEY`, pour créer les fun facts des nouveaux films.
4. Actions → « Mettre à jour les films » → Run workflow.
5. Importer le repo dans Vercel. Aucune variable n'est nécessaire.

En local : `npm install`, puis `npm run dev`.
