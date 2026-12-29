// Met à jour public/data/films.json. Lancé par .github/workflows/films.yml.
// Deux clés gratuites : TMDB_TOKEN et OMDB_KEY. Aucun service payant.
import { readFile, writeFile } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import { createGunzip } from 'node:zlib'
import { parseOmdb, isSelected, wikidataFacts, wikidataIds, isStale, awardQuery, readAwardRows, pickBest, keeps } from './lib.mjs'

const { TMDB_TOKEN, OMDB_KEY } = process.env
if (!TMDB_TOKEN || !OMDB_KEY) { console.error('Il manque TMDB_TOKEN ou OMDB_KEY.'); process.exit(1) }

const FILE = process.env.FILMS_FILE ?? new URL('../public/data/films.json', import.meta.url)
const REJECTS_FILE = process.env.REJECTS_FILE ?? new URL('../data/ecartes.json', import.meta.url)
const AGENT = 'CineTerra/0.4 (https://github.com/olivierqc1/cineterra)'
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
  try {
    return parseOmdb(await json(`https://www.omdbapi.com/?${new URLSearchParams({ apikey: OMDB_KEY, i: imdbId })}`))
  } catch (e) {
    if (e.message.startsWith('401')) { omdbCalls = OMDB_MAX; throw new Error('OMDb refuse : clé invalide ou limite du jour atteinte') }
    throw e
  }
}

// Notes IMDb de tous les films, publiées chaque jour par IMDb (usage personnel et non commercial).
async function loadImdb() {
  const res = await fetch('https://datasets.imdbws.com/title.ratings.tsv.gz')
  if (!res.ok) throw new Error(`${res.status} datasets.imdbws.com`)
  const map = new Map()
  for await (const line of createInterface({ input: Readable.fromWeb(res.body).pipe(createGunzip()) })) {
    const [id, note, votes] = line.split('\t')
    if (Number(votes) >= 10) map.set(id, [Number(note), Number(votes)])
  }
  if (!map.size) throw new Error('fichier IMDb vide')
  return map
}
// Sans ce fichier, on se rabat sur OMDb, limité à 1000 appels par jour.
async function quickRatings(id) {
  if (!imdb) return ratings(id)
  const x = imdb.get(id)
  return x ? { imdb: x[0], imdbVotes: x[1], rt: null } : null
}

async function pool(items, fn, size = 6) {
  const todo = items.values()
  await Promise.all(Array.from({ length: size }, async () => { for (const x of todo) await fn(x) }))
}

function fromTmdb(d, country) {
  const crew = (job) => d.credits?.crew?.filter((c) => c.job === job).map((c) => c.name).join(' et ') || null
  const t = d.translations?.translations?.filter((x) => x.iso_639_1 === 'es' && x.data?.overview) ?? []
  const es = (t.find((x) => x.iso_3166_1 === 'ES') ?? t[0])?.data
  const v = d.videos?.results?.filter((x) => x.site === 'YouTube' && x.type === 'Trailer') ?? []
  return {
    id: d.imdb_id, imdbId: d.imdb_id, tmdbId: d.id, title: d.title, originalTitle: d.original_title,
    year: Number(d.release_date?.slice(0, 4)) || null, country, countries: originsOf(d, country), genres: d.genres.map((g) => g.name),
    runtime: d.runtime || null, director: crew('Director'), cinematographer: crew('Director of Photography'),
    lang: d.original_language, sorted: 1, poster: d.poster_path, trailer: (v.find((x) => x.official) ?? v[0])?.key ?? null, synopsis: d.overview || '',
    wikidataId: d.external_ids?.wikidata_id || null,
    es: { title: es?.title || d.title, synopsis: es?.overview || '', facts: [], watch: [] },
  }
}
const details = (id) => tmdb(`/movie/${id}`, { append_to_response: 'credits,videos,external_ids,translations', include_video_language: 'fr,en,null' })

const wikidata = (ids, props, extra = {}) => json(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: 'wbgetentities', ids: ids.join('|'), props, format: 'json', ...extra })}`, { headers: { 'User-Agent': AGENT } })
const chunks = (list, n = 50) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

const isoCodes = []
// Pays d'origine, le principal en premier.
// TMDB range souvent les coproductions par ordre alphabétique : le pays du premier producteur passe devant.
const originsOf = (d, country) => {
  const all = [...new Set([...(d.origin_country ?? []).filter((o) => isoCodes.includes(o)), country])]
  const main = d.production_companies?.map((c) => c.origin_country).find((o) => all.includes(o))
  return main ? [main, ...all.filter((o) => o !== main)] : all
}
const base = JSON.parse(await readFile(FILE, 'utf8'))
const countries = JSON.parse(await readFile(new URL('../config/countries.json', import.meta.url), 'utf8'))
const AWARDS = JSON.parse(await readFile(new URL('../config/awards.json', import.meta.url), 'utf8'))
const rejects = JSON.parse(await readFile(REJECTS_FILE, 'utf8'))
isoCodes.push(...countries.map((c) => c.code))
const { cultures, main: mainOf } = JSON.parse(await readFile(new URL('../config/cultures.json', import.meta.url), 'utf8'))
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

// Tous les pays d'origine de chaque film, et sa langue.
for (const f of films.values()) f.countries ??= null
await pool([...films.values()].filter((f) => f.sorted !== 1 && f.tmdbId), (f) => attempt(f.title, async () => {
  const d = await tmdb(`/movie/${f.tmdbId}`)
  f.countries = [...new Set([...originsOf(d, f.country), ...(f.countries ?? [])])]
  f.lang = d.original_language
  f.sorted = 1 // pays principal vérifié
}))
for (const f of films.values()) f.countries ??= [f.country]
const imdb = await attempt('Notes IMDb', loadImdb)
console.log(imdb ? `Notes IMDb : ${imdb.size} titres` : 'Notes IMDb indisponibles, on passe par OMDb')

// 2. Prix et nominations, d'après Wikidata.
const awards = new Map() // imdbId -> [{ id, won, year }], dans l'ordre de config/awards.json
const awardIsos = new Map()
const answered = new Set()
for (const a of AWARDS) await attempt(`Prix ${a.id}`, async () => {
  const r = await json(`https://query.wikidata.org/sparql?${new URLSearchParams({ format: 'json', query: awardQuery(a.names, isoCodes) })}`, { headers: { 'User-Agent': AGENT, Accept: 'application/sparql-results+json' } })
  const rows = readAwardRows(r.results.bindings)
  console.log(`Prix ${a.id} : ${rows.size} films`)
  if (!rows.size) throw new Error('aucun film trouvé')
  answered.add(a.id)
  for (const [imdb, { won, year, isos }] of rows) {
    awards.set(imdb, [...(awards.get(imdb) ?? []), { id: a.id, won, year }])
    awardIsos.set(imdb, [...new Set([...(awardIsos.get(imdb) ?? []), ...isos])])
  }
  await sleep(1000)
})
// Si Wikidata n'a pas répondu pour un prix, on garde ce qu'on savait déjà.
const order = AWARDS.map((a) => a.id)
const awardsOf = (f) => [...(f.awards ?? []).filter((a) => !answered.has(a.id)), ...(awards.get(f.id) ?? [])].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
for (const f of films.values()) f.awards = awardsOf(f)

// 3. Chercher les bons films de chaque pays.
const byCode = new Map(countries.map((c) => [c.code, c]))
const searched = base.searched ?? {} // pays -> date de la dernière recherche
const known = new Map([...films.values()].flatMap((f) => [[f.id, f], [f.tmdbId, f]]))
const skip = (key) => known.has(key) || !isStale(rejects[key], 120)
const isMain = (c) => c.pages >= 4
const add = (f, code) => { if (f && !f.countries.includes(code)) f.countries.push(code) }
// Une cible est un pays, ou un cinéma régional (config/cultures.json).
const isCulture = (f, c) => (mainOf[f.id] ?? f.countries[0]) === c.country && c.langs.includes(f.lang)
const inTarget = (f, t) => (t.langs ? isCulture(f, t) : f.countries.includes(t.code))
const keyOf = (t) => t.id ?? t.code
const targets = [...cultures, ...countries]
const size = (t) => [...films.values()].filter((f) => inTarget(f, t)).length
const candidates = new Map(targets.map((t) => [keyOf(t), []]))
const seen = new Set()

async function consider(tmdbId, wanted, awarded, force = false) {
  if (!tmdbId || seen.has(tmdbId) || (force ? known.has(tmdbId) : skip(tmdbId))) return
  seen.add(tmdbId)
  const d = await details(tmdbId)
  const c = wanted ?? byCode.get(d.origin_country?.find((o) => byCode.has(o)))
  if (wanted?.langs && originsOf(d, wanted.country)[0] !== wanted.country) { seen.delete(tmdbId); return }
  if (!d.imdb_id || !c) { rejects[tmdbId] = today; return }
  if (films.has(d.imdb_id)) return
  const r = await quickRatings(d.imdb_id)
  if (!r) { if (imdb) rejects[tmdbId] = today; return }
  // Sous 7 sur IMDb, un bon score Rotten Tomatoes peut suffire : on le demande à OMDb.
  if (imdb && r.imdb >= 6 && r.imdb < 7 && r.imdbVotes >= c.minImdbVotes && omdbCalls < OMDB_MAX / 3) r.rt = (await attempt(`OMDb ${d.imdb_id}`, () => ratings(d.imdb_id)))?.rt ?? null
  candidates.get(keyOf(c)).push({ f: fromTmdb(d, c.country ?? c.code), r, awarded })
}

const ranked = [...awards].filter(([id]) => !skip(id)).sort((a, b) => b[1].filter((x) => x.won).length - a[1].filter((x) => x.won).length)
const awarded = new Set(countries.flatMap((c) => ranked.filter(([id]) => awardIsos.get(id).includes(c.code)).slice(0, isMain(c) ? 400 : 40).map(([id]) => id)))
await pool([...awarded], (id) => attempt(`Film ${id}`, async () => {
  const hit = (await tmdb(`/find/${id}`, { external_source: 'imdb_id' })).movie_results?.[0]
  if (hit) await consider(hit.id, null, true)
  else rejects[id] = today
}))
// Les cinémas régionaux d'abord : leurs seuils sont plus bas que ceux du pays entier.
async function search(t) {
  const key = keyOf(t), empty = !size(t)
  if (!empty && !isStale(searched[key], isMain(t) ? 6 : 30)) return
  // Première recherche, ou rien trouvé : on redonne leur chance aux films déjà refusés.
  const force = empty || !searched[key]
  for (let page = 1; page <= (t.pages ?? 3); page++) {
    const r = await tmdb('/discover/movie', {
      with_origin_country: t.country ?? t.code, ...(t.langs && { with_original_language: t.langs.join('|') }),
      sort_by: isMain(t) ? 'vote_average.desc' : 'vote_count.desc', 'vote_count.gte': empty ? 1 : t.minTmdbVotes, 'with_runtime.gte': 50, include_adult: 'false', page,
    })
    for (const m of r.results) {
      if (known.has(m.id)) add(known.get(m.id), t.country ?? t.code)
      else await attempt(`Film ${m.id}`, () => consider(m.id, t, false, force))
    }
    if (page >= r.total_pages) break
  }
  searched[key] = today
}
await pool(cultures, (t) => attempt(t.id, () => search(t)))
await pool(countries, (t) => attempt(t.name, () => search(t)))
for (const t of targets) {
  const list = candidates.get(keyOf(t))
  const chosen = pickBest(list, t, size(t), isMain(t) ? 100 : 25)
  for (const { f, r, awarded } of list) {
    if (films.has(f.id)) add(films.get(f.id), t.country ?? t.code)
    else if (chosen.some((x) => x.f === f)) { films.set(f.id, { ...f, ...r, ratingsAt: r.rt == null ? null : today, facts: [], watch: [], awards: awardsOf(f), source: null }); delete rejects[f.id]; delete rejects[f.tmdbId] }
    else rejects[f.tmdbId] = rejects[f.id] = today // revu dans 120 jours
  }
}

// 4. Compléter les notes Rotten Tomatoes, puis rafraîchir celles de plus de 30 jours.
for (const f of [...films.values()].sort((a, b) => (a.ratingsAt ?? '').localeCompare(b.ratingsAt ?? ''))) if (isStale(f.ratingsAt, 30) && omdbCalls < OMDB_MAX) await attempt(f.title, async () => {
  const r = await ratings(f.imdbId)
  if (r) Object.assign(f, { imdb: r.imdb ?? f.imdb, imdbVotes: r.imdbVotes ?? f.imdbVotes, rt: r.rt ?? f.rt, ratingsAt: today })
})

// Le fichier d'IMDb est plus à jour qu'OMDb : il a le dernier mot. Puis on retire les films passés sous la barre.
for (const f of films.values()) {
  const x = imdb?.get(f.id)
  if (x) { f.imdb = x[0]; f.imdbVotes = x[1] }
  if (!keeps(f)) { films.delete(f.id); rejects[f.id] = rejects[f.tmdbId] = today; console.log(`Retiré : ${f.title} (${f.imdb})`) }
}

// 5. Fun facts gratuits de Wikidata pour les films sans texte écrit à la main.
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
await writeFile(FILE, `{"updatedAt":"${today}","demo":${demo},"searched":${JSON.stringify(searched)},"films":[\n${list.map((f) => JSON.stringify(f)).join(',\n')}\n]}\n`)
await writeFile(REJECTS_FILE, JSON.stringify(rejects, null, 0).replaceAll(',', ',\n') + '\n')
const covered = countries.filter((c) => list.some((f) => f.countries.includes(c.code)))
console.log(cultures.map((c) => `${c.fr.name} ${size(c)}`).join(', '))
console.log(`${covered.length} pays sur ${countries.length} avec au moins un film`)
console.log(`${list.length} films (${list.length - base.films.length} nouveaux), dont ${list.filter((f) => f.awards?.length).length} primés ou nommés, ${omdbCalls} appels OMDb, ${errors.length} erreurs`)
errors.slice(0, 20).forEach((e) => console.log(' -', e))
if (demo) { console.error('Aucune note IMDb reçue : vérifie les clés.'); process.exit(1) }
