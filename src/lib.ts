import { useEffect, useState } from 'react'
import countries from '../config/countries.json'
import awards from '../config/awards.json'
import cultureData from '../config/cultures.json'
import { lang } from './i18n'

export type Film = {
  id: string; imdbId: string; title: string; originalTitle: string; year: number | null; country: string; countries?: string[]; lang?: string | null
  genres: string[]; runtime: number | null; director: string | null; cinematographer: string | null
  imdb: number | null; imdbVotes: number | null; rt: number | null; poster: string | null; trailer: string | null
  synopsis: string; facts: { type: string; text: string }[]; watch: string[]; source: string | null
  awards?: { id: string; won: boolean; year: number | null }[]
  es?: { title: string; synopsis: string; facts: string[]; watch: string[] }
}
export type Data = { updatedAt: string; demo: boolean; films: Film[]; searched?: Record<string, string> }

export const awardInfo = (id: string) => awards.find((a) => a.id === id)
// Le prix à mettre en avant : d'abord une victoire, sinon une nomination.
export const topAward = (f: Film) => f.awards?.find((a) => a.won) ?? f.awards?.[0]

export const COUNTRIES = countries
export const countryName = (code: string) => countries.find((c) => c.code === code)?.[lang === 'es' ? 'es' : 'name'] ?? code
// Une coproduction se retrouve depuis chacun de ses pays.
// `main` corrige à la main les rares coproductions mal classées.
const mainOf = cultureData.main as Record<string, string>
export const countriesOf = (f: Film) => {
  const all = f.countries ?? [f.country], main = mainOf[f.id]
  return main ? [main, ...all.filter((c) => c !== main)] : all
}
// Cinémas régionaux : Québec, Bollywood, cinéma catalan… (config/cultures.json)
export type Culture = (typeof cultureData.cultures)[number]
export const CULTURES = cultureData.cultures
export const culturesIn = (code: string) => CULTURES.filter((c) => c.country === code)
export const cultureText = (c: Culture) => c[lang === 'es' ? 'es' : 'fr']
export const cultureIntro = (code: string) => (cultureData.intros as Record<string, { fr: string; es: string }>)[code]?.[lang === 'es' ? 'es' : 'fr']
export const cultureLinks = (code: string) => (cultureData.see as Record<string, string[]>)[code] ?? []
export const cultureOf = (f: Film) => CULTURES.find((c) => c.country === countriesOf(f)[0] && c.langs.includes(f.lang ?? ''))
// Moins de 100 votes sur IMDb : la note n'est pas encore fiable.
export const isDiscovery = (f: Film) => f.imdbVotes != null && f.imdbVotes < 100
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const filmTitle = (f: Film) => (lang === 'es' && f.es?.title) || f.title

declare global { interface Window { __FILMS__?: Data } }
export async function loadFilms(): Promise<Data> {
  if (window.__FILMS__) return window.__FILMS__
  const r = await fetch(`${import.meta.env.BASE_URL}data/films.json`)
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

export type Saved = { seen: string[]; later: string[]; ratings: Record<string, number> }
const cleanRatings = (x: unknown) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([id, n]) => /^tt\d+$/.test(id) && Number.isInteger(n) && n >= 1 && n <= 10)) as Record<string, number>
const KEY = 'cineterra.v1'
export function useSaved() {
  const [saved, set] = useState<Saved>(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? ''); return { seen: s.seen ?? [], later: s.later ?? [], ratings: cleanRatings(s.ratings) } }
    catch { return { seen: [], later: [], ratings: {} } }
  })
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(saved)) } catch { /* stockage indisponible */ } }, [saved])
  // Noter un film le marque comme vu. Appuyer deux fois sur la même note l'efface.
  const rate = (id: string, n: number) => set((s) => {
    const { [id]: old, ...ratings } = s.ratings
    return { seen: s.seen.includes(id) ? s.seen : [...s.seen, id], later: s.later.filter((x) => x !== id), ratings: old === n ? ratings : { ...ratings, [id]: n } }
  })
  const toggle = (list: 'seen' | 'later', id: string) => set((s) => {
    const on = !s[list].includes(id)
    const next = { ...s, [list]: on ? [...s[list], id] : s[list].filter((x) => x !== id) }
    if (list === 'seen' && on) next.later = next.later.filter((x) => x !== id)
    if (list === 'seen' && !on) { const { [id]: _, ...ratings } = s.ratings; next.ratings = ratings }
    return next
  })
  // Ajoute une sauvegarde à ce qui est déjà là. Renvoie false si le texte n'est pas valide.
  const restore = (text: string) => {
    try {
      const s = JSON.parse(text)
      const ids = (x: unknown) => { if (!Array.isArray(x)) throw new Error(); return x.filter((i): i is string => /^tt\d+$/.test(i)) }
      const seen = ids(s.seen), later = ids(s.later)
      set((old) => { const all = [...new Set([...old.seen, ...seen])]; return { seen: all, later: [...new Set([...old.later, ...later])].filter((i) => !all.includes(i)), ratings: { ...old.ratings, ...cleanRatings(s.ratings) } } })
      return true
    } catch { return false }
  }
  return { saved, toggle, rate, restore }
}

const read = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
export function useSetting(key: string, initial: string) {
  const [value, set] = useState(() => read(key) ?? initial)
  useEffect(() => { try { localStorage.setItem(key, value) } catch { /* stockage indisponible */ } }, [key, value])
  return [value, set] as const
}

export function useHash() {
  const read = () => location.hash.slice(1) || 'explorer'
  const [hash, set] = useState(read)
  useEffect(() => {
    const on = () => { set(read()); scrollTo(0, 0) }
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}
