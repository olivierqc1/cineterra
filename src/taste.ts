// Notes personnelles et suggestions. Tout est calculé dans le navigateur, sans réseau.
// Comme dans MusicTerra : on part des films bien notés et on cherche les plus proches,
// selon le style, le pays ou le cinéma régional, l'époque et l'équipe du film.
import { COUNTRIES, countriesOf, cultureOf, type Film } from './lib'

export type Ratings = Record<string, number>

// Note IMDb pondérée : 8,6 avec 40 votes pèse moins que 8,2 avec 50 000.
const PRIOR = 1500, AVERAGE = 6.8
export const solid = (f: Film) => { const v = f.imdbVotes ?? 0; return ((f.imdb ?? AVERAGE) * v + AVERAGE * PRIOR) / (v + PRIOR) }

// Incontournables : les 5 meilleurs de chaque pays ou cinéma régional, et les grands prix bien notés.
const PER_PLACE = 5
export function essentials(films: Film[]) {
  const places = new Map<string, Film[]>()
  for (const f of films) for (const p of new Set([countriesOf(f)[0], cultureOf(f)?.id])) if (p) places.set(p, [...(places.get(p) ?? []), f])
  const out = new Set(films.filter((f) => f.awards?.some((a) => a.won) && (f.imdb ?? 0) >= 7.3).map((f) => f.id))
  for (const list of places.values()) for (const f of list.sort((a, b) => solid(b) - solid(a)).slice(0, PER_PLACE)) out.add(f.id)
  return out
}

export const PERIODS = [[0, 1959], [1960, 1979], [1980, 1999], [2000, 2009], [2010, 2019], [2020, 9999]] as const
export const periodOf = (f: Film) => PERIODS.findIndex(([a, b]) => (f.year ?? 0) >= a && (f.year ?? 0) <= b)
const region = new Map(COUNTRIES.map((c) => [c.code, c.region]))
export const regionOfFilm = (f: Film) => region.get(countriesOf(f)[0])

type Vector = Map<string, number>
export class Taste {
  private vectors = new Map<string, Vector>()
  constructor(private films: Film[]) {
    const raw = films.map((f) => {
      const v: Vector = new Map()
      for (const g of f.genres) v.set(`g:${g}`, 1)
      for (const c of countriesOf(f)) v.set(`p:${c}`, 0.7)
      const culture = cultureOf(f)
      if (culture) v.set(`c:${culture.id}`, 0.7)
      v.set(`r:${regionOfFilm(f)}`, 0.5)
      v.set(`t:${periodOf(f)}`, 0.7)
      for (const d of f.director?.split(' et ') ?? []) v.set(`d:${d}`, 0.8)
      if (f.cinematographer) v.set(`i:${f.cinematographer}`, 0.3)
      return v
    })
    // Un trait rare (le western) dit plus qu'un trait courant (le drame).
    const count = new Map<string, number>()
    for (const v of raw) for (const k of v.keys()) count.set(k, (count.get(k) ?? 0) + 1)
    raw.forEach((v, i) => {
      let norm = 0
      for (const [k, x] of v) { const y = x * Math.sqrt(Math.log(1 + films.length / count.get(k)!)); v.set(k, y); norm += y * y }
      norm = Math.sqrt(norm) || 1
      for (const [k, x] of v) v.set(k, x / norm)
      this.vectors.set(films[i].id, v)
    })
  }

  // De 0 (rien en commun) à 1 (identiques) : une case de la matrice de similarité.
  similarity(a: string, b: string) {
    let va = this.vectors.get(a), vb = this.vectors.get(b)
    if (!va || !vb) return 0
    if (va.size > vb.size) [va, vb] = [vb, va]
    let s = 0
    for (const [k, x] of va) s += x * (vb.get(k) ?? 0)
    return s
  }

  near(id: string, skip: Set<string>, n = 4) {
    return this.films.filter((f) => f.id !== id && !skip.has(f.id)).map((film) => ({ film, s: this.similarity(id, film.id) + solid(film) / 40 })).sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.film)
  }

  // Chaque film non vu reçoit un score. Aimer (6 et plus) rapproche, ne pas aimer éloigne un peu moins.
  scores(ratings: Ratings, skip: Set<string>) {
    const rated = Object.entries(ratings).filter(([id]) => this.vectors.has(id)).map(([id, r]) => ({ id, w: r >= 6 ? r - 5 : (r - 6) * 0.5 }))
    const total = Math.sqrt(rated.reduce((n, r) => n + Math.abs(r.w), 0)) || 1
    return this.films.filter((f) => !skip.has(f.id)).map((film) => {
      let s = 0, best = 0, because = ''
      for (const r of rated) { const x = r.w * this.similarity(r.id, film.id); s += x; if (x > best) { best = x; because = r.id } }
      return { film, because, score: s / total + (solid(film) - AVERAGE) * 0.35 }
    }).sort((a, b) => b.score - a.score)
  }
}
export type Scored = ReturnType<Taste['scores']>[number]

// Évite dix films du même pays ou du même réalisateur.
export function varied(list: Scored[], n: number, perPlace = 2) {
  const place = new Map<string, number>(), directors = new Set<string>(), out: Scored[] = []
  for (const x of list) {
    const p = cultureOf(x.film)?.id ?? countriesOf(x.film)[0], d = x.film.director ?? x.film.id
    if ((place.get(p) ?? 0) >= perPlace || directors.has(d)) continue
    place.set(p, (place.get(p) ?? 0) + 1); directors.add(d); out.push(x)
    if (out.length === n) break
  }
  return out
}
