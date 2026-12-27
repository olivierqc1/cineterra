// Met à jour public/data/films.json. Lancé par .github/workflows/films.yml.
// Deux clés gratuites : TMDB_TOKEN et OMDB_KEY. Aucun service payant.
import { readFile, writeFile } from 'node:fs/promises'
import { parseOmdb, isSelected, wikidataFacts, wikidataIds, isStale } from './lib.mjs'

const { TMDB_TOKEN, OMDB_KEY } = process.env
if (!TMDB_TOKEN || !OMDB_KEY) { console.error('Il manque TMDB_TOKEN ou OMDB_KEY.'); process.exit(1) }

const FILE = process.env.FILMS_FILE ?? new URL('../public/data/films.json', import.meta.url)
const PAGES = Number(process.env.PAGES ?? 3)          // 20 films par page et par pays
const OMDB_MAX = Number(process.env.OMDB_MAX ?? 900)  // limite gratuite : 1000 par jour
const today = new Date().toISOString().slice(0, 10)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function json(url, options, tries = 3) {
  const res = await fetch(url, options)
  if ((res.status === 429 || res.status >= 500) && tries > 1) { await sleep(2000); return json(url, options, tries - 1) }
  // Le chemin seul : l'adresse complète contient la clé OMDb.
  if (!res.ok) throw new Error(`${res.status} ${new URL(url).host}${new URL(url).pathname}`)
  return res.json()
}
const tmdb = (path, params = {}) => json(`https://api.themoviedb.org/3${path}?${new URLSearchParams({ language: 'fr-FR', ...params })}`, { headers: { Authorization: `Bearer ${TMDB_TOKEN}` } })

let omdbCalls = 0
async function ratings(imdbId) {
  if (omdbCalls >= OMDB_MAX) return null
  omdbCalls++
  return parseOmdb(await json(`https://www.omdbapi.com/?${new URLSearchParams({ apikey: OMDB_KEY, i: imdbId })}`))
}

function fromTmdb(d, country) {
  const crew = (job) => d.credits?.crew?.filter((c) => c.job === job).map((c) => c.name).join(' et ') || null
  const t = d.translations?.translations?.filter((x) => x.iso_639_1 === 'es' && x.data?.overview) ?? []
  const es = (t.find((x) => x.iso_3166_1 === 'ES') ?? t[0])?.data
  const v = d.videos?.results?.filter((x) => x.site === 'YouTube' && x.type === 'Trailer') ?? []
  return {
    id: d.imdb_id, imdbId: d.imdb_id, tmdbId: d.id, title: d.title, originalTitle: d.original_title,
    year: Number(d.release_date?.slice(0, 4)) || null, country, genres: d.genres.map((g) => g.name),
    runtime: d.runtime || null, director: crew('Director'), cinematographer: crew('Director of Photography'),
    poster: d.poster_path, trailer: (v.find((x) => x.official) ?? v[0])?.key ?? null, synopsis: d.overview || '',
    wikidataId: d.external_ids?.wikidata_id || null,
    es: { title: es?.title || d.title, synopsis: es?.overview || '', facts: [], watch: [] },
  }
}
const details = (id) => tmdb(`/movie/${id}`, { append_to_response: 'credits,videos,external_ids,translations', include_video_language: 'fr,en,null' })

const wikidata = (ids, props, extra = {}) => json(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: 'wbgetentities', ids: ids.join('|'), props, format: 'json', ...extra })}`, { headers: { 'User-Agent': 'CineTerra/0.2 (https://github.com/olivierqc1/cineterra)' } })
const chunks = (list, n = 50) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

const base = JSON.parse(await readFile(FILE, 'utf8'))
const countries = JSON.parse(await readFile(new URL('../config/countries.json', import.meta.url), 'utf8'))
const films = new Map(base.films.map((f) => [f.id, f]))
const errors = []
const attempt = async (label, fn) => { try { return await fn() } catch (e) { errors.push(`${label} : ${e.message}`); return null } }

// 1. Compléter les films écrits à la main (affiche, bande-annonce) sans toucher à leurs textes.
for (const f of [...films.values()].filter((f) => !f.tmdbId)) await attempt(f.title, async () => {
  const hit = (await tmdb(`/find/${f.imdbId}`, { external_source: 'imdb_id' })).movie_results?.[0]
  if (!hit || Math.abs(Number(hit.release_date?.slice(0, 4)) - f.year) > 1) throw new Error('identifiant IMDb à vérifier')
  const d = fromTmdb(await details(hit.id), f.country)
  Object.assign(f, { tmdbId: d.tmdbId, poster: d.poster, trailer: d.trailer })
})

// 2. Chercher de nouveaux films, un pays à la fois.
const known = new Set([...films.values()].map((f) => f.tmdbId))
const lists = []
for (const c of countries) {
  const list = []
  for (let page = 1; page <= PAGES; page++) {
    const r = await attempt(`${c.name}, page ${page}`, () => tmdb('/discover/movie', { with_origin_country: c.code, sort_by: 'vote_average.desc', 'vote_count.gte': c.minTmdbVotes, include_adult: 'false', page }))
    list.push(...(r?.results ?? []).map((m) => ({ id: m.id, c })))
    if (!r || page >= r.total_pages) break
  }
  lists.push(list)
}
// On alterne les pays, pour qu'aucun ne consomme toute la limite OMDb.
const queue = []
for (let i = 0; lists.some((l) => i < l.length); i++) for (const l of lists) if (l[i]) queue.push(l[i])
for (const { id, c } of queue) {
  if (known.has(id) || omdbCalls >= OMDB_MAX) continue
  known.add(id)
  await attempt(`TMDB ${id}`, async () => {
    const f = fromTmdb(await details(id), c.code)
    if (!f.imdbId || films.has(f.imdbId)) return
    const r = await ratings(f.imdbId)
    if (r && isSelected(r, c)) films.set(f.id, { ...f, ...r, ratingsAt: today, facts: [], watch: [], source: null })
  })
}

// 3. Rafraîchir les notes de plus de 30 jours.
for (const f of films.values()) if (isStale(f.ratingsAt, 30) && omdbCalls < OMDB_MAX) await attempt(f.title, async () => {
  const r = await ratings(f.imdbId)
  if (r) Object.assign(f, { imdb: r.imdb ?? f.imdb, imdbVotes: r.imdbVotes ?? f.imdbVotes, rt: r.rt ?? f.rt, ratingsAt: today })
})

// 4. Fun facts gratuits de Wikidata pour les films sans texte écrit à la main.
const todo = [...films.values()].filter((f) => f.wikidataId && !f.facts.length && isStale(f.factsAt, 90))
for (const group of chunks(todo)) await attempt('Wikidata', async () => {
  const { entities } = await wikidata(group.map((f) => f.wikidataId), 'claims')
  const labels = {}
  for (const ids of chunks([...new Set(group.flatMap((f) => wikidataIds(entities[f.wikidataId]?.claims)))])) {
    const r = await wikidata(ids, 'labels', { languages: 'fr|es', languagefallback: '1' })
    for (const id of ids) labels[id] = { fr: r.entities[id]?.labels?.fr?.value, es: r.entities[id]?.labels?.es?.value }
  }
  for (const f of group) {
    const out = wikidataFacts(entities[f.wikidataId]?.claims, labels)
    f.factsAt = today
    if (out.facts.length) { f.facts = out.facts; f.es.facts = out.es; f.source = `https://www.wikidata.org/wiki/${f.wikidataId}` }
  }
})

const list = [...films.values()]
const demo = !list.some((f) => f.imdb)
await writeFile(FILE, JSON.stringify({ updatedAt: today, demo, films: list }, null, 1))
console.log(`${list.length} films (${list.length - base.films.length} nouveaux), ${omdbCalls} appels OMDb, ${errors.length} erreurs`)
errors.slice(0, 20).forEach((e) => console.log(' -', e))
if (demo) { console.error('Aucune note IMDb reçue : vérifie les clés.'); process.exit(1) }
