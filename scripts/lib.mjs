// Fonctions pures, testées dans scripts/lib.test.mjs.
export const MIN_IMDB = 7
export const MIN_RT = 80
export const MIN_IMDB_AWARDED = 6.5 // films primés ou nommés, avec moitié moins de votes

export function parseOmdb(d) {
  if (!d || d.Response === 'False') return null
  const num = (s) => { const n = parseFloat(String(s ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : null }
  const rt = d.Ratings?.find((r) => r.Source === 'Rotten Tomatoes')?.Value
  return { imdb: num(d.imdbRating), imdbVotes: num(d.imdbVotes), rt: num(rt) }
}

export function isSelected(f, country, awarded = false) {
  if ((f.imdbVotes ?? 0) < country.minImdbVotes * (awarded ? 0.5 : 1)) return false
  return (f.imdb ?? 0) >= (awarded ? MIN_IMDB_AWARDED : MIN_IMDB) || (f.rt ?? 0) >= MIN_RT
}

// Choisit les films d'un pays. Si peu de films atteignent la note voulue, on complète avec
// les meilleurs disponibles, pour qu'un pays peu représenté ait quand même quelque chose à proposer.
export const ENOUGH = 10
const MIN_IMDB_FILL = 6
const MIN_VOTES_FILL = 100
const usable = (r) => (r.imdb ?? 0) >= MIN_IMDB_FILL && (r.imdbVotes ?? 0) >= MIN_VOTES_FILL
export function pickBest(candidates, country, have = 0, max = 25) {
  const best = [...candidates].sort((a, b) => (b.r.imdb ?? 0) - (a.r.imdb ?? 0))
  const good = best.filter((x) => isSelected(x.r, country, x.awarded)).slice(0, max)
  // Rien du tout : on montre jusqu'à 3 films prometteurs, même avec peu de votes. L'app les signale.
  if (!have && !best.some((x) => usable(x.r))) return best.filter((x) => (x.r.imdb ?? 0) >= MIN_IMDB_FILL).slice(0, 3)
  const missing = ENOUGH - have - good.length
  if (missing <= 0) return good
  const fill = best.filter((x) => !good.includes(x) && usable(x.r))
  return [...good, ...fill.slice(0, missing)]
}

// Un film déjà choisi reste tant qu'il garde 6 sur IMDb, ou 80 % sur Rotten Tomatoes.
// Les fiches écrites à la main (champ watch) restent toujours.
export const keeps = (f) => f.watch?.length > 0 || f.imdb == null || f.imdb >= MIN_IMDB_FILL || (f.rt ?? 0) >= MIN_RT

// Fun facts gratuits, tirés de Wikidata. `labels` associe un identifiant à ses noms { fr, es }.
const PROPS = [
  { id: 'P915', type: 'Tournage', fr: 'Lieux de tournage : ', es: 'Lugares de rodaje: ' },
  { id: 'P144', type: 'Origine', fr: "Le film s'inspire de : ", es: 'La película se basa en: ' },
  { id: 'P166', type: 'Récompense', fr: 'Prix reçus : ', es: 'Premios: ' },
]
const MAX_VALUES = 4
const values = (claims, prop) => [...new Set((claims?.[prop] ?? [])
  .filter((c) => c.rank !== 'deprecated').map((c) => c.mainsnak?.datavalue?.value?.id).filter(Boolean))].slice(0, MAX_VALUES)

export const wikidataIds = (claims) => PROPS.flatMap((p) => values(claims, p.id))

export function wikidataFacts(claims, labels) {
  const facts = [], es = []
  for (const p of PROPS) {
    const names = values(claims, p.id).map((id) => labels[id]).filter((l) => l?.fr && l?.es)
    if (!names.length) continue
    facts.push({ type: p.type, text: p.fr + names.map((l) => l.fr).join(', ') + '.' })
    es.push(p.es + names.map((l) => l.es).join(', ') + '.')
  }
  return { facts, es }
}

// Requête Wikidata : films de nos pays qui ont gagné (P166) un prix ou y ont été nommés (P1411).
export const awardQuery = (names, isoCodes) => `SELECT DISTINCT ?imdb ?iso ?won ?year WHERE {
  VALUES ?name { ${names.map((n) => `${JSON.stringify(n)}@en`).join(' ')} }
  ?award rdfs:label|skos:altLabel ?name .
  VALUES (?p ?ps ?won) { (p:P166 ps:P166 1) (p:P1411 ps:P1411 0) }
  ?film ?p ?s . ?s ?ps ?award .
  VALUES ?iso { ${isoCodes.map((c) => JSON.stringify(c)).join(' ')} }
  ?film wdt:P345 ?imdb ; wdt:P495/wdt:P297 ?iso .
  OPTIONAL { ?s pq:P585 ?date . BIND(YEAR(?date) AS ?year) }
}`

// Une ligne par film : gagner l'emporte sur être nommé.
export function readAwardRows(rows) {
  const out = new Map()
  for (const r of rows) {
    const imdb = r.imdb?.value
    if (!/^tt\d+$/.test(imdb ?? '')) continue
    const won = r.won.value === '1', year = Number(r.year?.value) || null
    const old = out.get(imdb) ?? { won: false, year: null, isos: [] }
    const better = won && !old.won
    out.set(imdb, { won: old.won || won, year: better ? year ?? old.year : old.year ?? (won === old.won ? year : null), isos: [...new Set([...old.isos, r.iso.value])] })
  }
  return out
}

export const isStale = (date, days, now = Date.now()) => !date || now - Date.parse(date) > days * 864e5
