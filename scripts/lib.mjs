// Fonctions pures, testées dans scripts/lib.test.mjs.
export const MIN_IMDB = 7
export const MIN_RT = 80

export function parseOmdb(d) {
  if (!d || d.Response === 'False') return null
  const num = (s) => { const n = parseFloat(String(s ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : null }
  const rt = d.Ratings?.find((r) => r.Source === 'Rotten Tomatoes')?.Value
  return { imdb: num(d.imdbRating), imdbVotes: num(d.imdbVotes), rt: num(rt) }
}

export function isSelected(f, country) {
  if ((f.imdbVotes ?? 0) < country.minImdbVotes) return false
  return (f.imdb ?? 0) >= MIN_IMDB || (f.rt ?? 0) >= MIN_RT
}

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

export const isStale = (date, days, now = Date.now()) => !date || now - Date.parse(date) > days * 864e5
