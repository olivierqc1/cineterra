# CineTerra

Découvre des films du monde entier, avec leurs notes et les secrets de leur tournage.

## Mise en route
1. Créer un jeton TMDB (« API Read Access Token ») et une clé OMDb.
2. Dans GitHub : Settings → Secrets and variables → Actions, ajouter `TMDB_TOKEN` et `OMDB_KEY`. Les deux sont gratuits.
3. Actions → « Mettre à jour les films » → Run workflow.
4. Settings → Pages → Source : « GitHub Actions ». Le site est à https://olivierqc1.github.io/cineterra/ et se met à jour à chaque changement.

En local : `npm install`, puis `npm run dev`.
