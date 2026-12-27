// Met à jour public/data/films.json. Lancé par .github/workflows/films.yml.
// TMDB_TOKEN et OMDB_KEY sont obligatoires. ANTHROPIC_API_KEY est facultatif (fun facts automatiques).
import { readFile, writeFile } from 'node:fs/promises'
import { parseOmdb, isSelected, verifiedFacts, isStale } from './lib.mjs'

const { TMDB_TOKEN, OMDB_KEY, ANTHROPIC_API_KEY } = process.env
if (!TMDB_TOKEN || !OMDB_KEY) { console.error('Il manque TMDB_TOKEN ou OMDB_KEY.'); process.exit(1) }

const FILE = process.env.FILMS_FILE ?? new URL('../public/data/films.json', import.meta.url)
const PAGES = Number(process.env.PAGES ?? 3)          // 20 films par page et par pays
const OMDB_MAX = Number(process.env.OMDB_MAX ?? 900)  // limite gratuite : 1000 par jour
const FACTS_MAX = Number(process.env.FACTS_MAX ?? 40) // films enrichis par l'IA à chaque passage
const MODEL = process.env.FACTS_MODEL ?? 'claude-haiku-5-5'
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
  const v = d.videos?.results?.filter((x) => x.site === 'YouTube' && x.type === 'Trailer') ?? []
  return {
    id: d.imdb_id, imdbId: d.imdb_id, tmdbId: d.id, title: d.title, originalTitle: d.original_title,
    year: Number(d.release_date?.slice(0, 4)) || null, country, genres: d.genres.map((g) => g.name),
    runtime: d.runtime || null, director: crew('Director'), cinematographer: crew('Director of Photography'),
    poster: d.poster_path, trailer: (v.find((x) => x.official) ?? v[0])?.key ?? null, synopsis: d.overview || '',
  }
}
const details = (id) => tmdb(`/movie/${id}`, { append_to_response: 'credits,videos,external_ids', include_video_language: 'fr,en,null' })

async function wikipedia(film) {
  const { wikidata_id } = await tmdb(`/movie/${film.tmdbId}/external_ids`)
  if (!wikidata_id) return null
  const headers = { 'User-Agent': 'CineTerra/0.1 (https://github.com/olivierqc1/cineterra)' }
  const wd = await json(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: 'wbgetentities', ids: wikidata_id, props: 'sitelinks', format: 'json' })}`, { headers })
  const title = wd.entities?.[wikidata_id]?.sitelinks?.enwiki?.title
  if (!title) return null
  const w = await json(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', prop: 'extracts', explaintext: '1', titles: title, format: 'json', formatversion: '2' })}`, { headers })
  const text = w.query?.pages?.[0]?.extract
  return text?.length > 3000 ? { text: text.slice(0, 40000), url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}` } : null
}

// L'IA reçoit uniquement l'article Wikipédia, jamais les données de TMDB.
async function facts(article) {
  const r = await json('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: MODEL, max_tokens: 1500,
      messages: [{ role: 'user', content: `<article>\n${article}\n</article>\n\nÀ partir de cet article seulement, trouve jusqu'à 3 faits surprenants sur la fabrication du film (tournage, image, lumière, son, casting, décor) et jusqu'à 2 choses à remarquer en le regardant. Aucun spoiler. Écris en français simple, une phrase par fait, sans recopier l'article. Pour chaque fait, "quote" est un extrait exact de l'article, en anglais, qui le prouve. S'il n'y a rien de solide, renvoie des listes vides.\nRéponds seulement avec ce JSON : {"facts":[{"type":"Tournage","text":"...","quote":"..."}],"watch":[{"type":"Image","text":"...","quote":"..."}]}` }],
    }),
  })
  const raw = r.content.filter((c) => c.type === 'text').map((c) => c.text).join('')
  const out = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1))
  return { facts: verifiedFacts(out.facts, article), watch: verifiedFacts(out.watch, article).slice(0, 2).map((f) => f.text) }
}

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

// 4. Fun facts, seulement si la clé est présente.
if (ANTHROPIC_API_KEY) {
  const todo = [...films.values()].filter((f) => f.tmdbId && !f.facts.length && !f.factsAt).slice(0, FACTS_MAX)
  for (const f of todo) await attempt(`Faits, ${f.title}`, async () => {
    const page = await wikipedia(f)
    if (page) { const out = await facts(page.text); if (out.facts.length) Object.assign(f, out, { source: page.url }) }
    f.factsAt = today
  })
}

const list = [...films.values()]
const demo = !list.some((f) => f.imdb)
await writeFile(FILE, JSON.stringify({ updatedAt: today, demo, films: list }, null, 1))
console.log(`${list.length} films (${list.length - base.films.length} nouveaux), ${omdbCalls} appels OMDb, ${errors.length} erreurs`)
errors.slice(0, 20).forEach((e) => console.log(' -', e))
if (demo) { console.error('Aucune note IMDb reçue : vérifie les clés.'); process.exit(1) }
