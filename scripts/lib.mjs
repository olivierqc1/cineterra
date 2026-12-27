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

const norm = (s) => String(s).replace(/[’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase()

// Garde seulement les faits dont la citation se trouve vraiment dans l'article.
export function verifiedFacts(facts, article) {
  const text = norm(article)
  return (Array.isArray(facts) ? facts : [])
    .filter((f) => f?.text && f?.type && typeof f.quote === 'string' && norm(f.quote).length >= 25 && text.includes(norm(f.quote)))
    .slice(0, 3)
    .map(({ type, text }) => ({ type: String(type), text: String(text) }))
}

export const isStale = (date, days, now = Date.now()) => !date || now - Date.parse(date) > days * 864e5
