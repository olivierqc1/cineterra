export type Lang = 'fr' | 'es'
const KEY = 'cineterra.langue'

function first(): Lang {
  try { const s = localStorage.getItem(KEY); if (s === 'fr' || s === 'es') return s } catch { /* stockage indisponible */ }
  return navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'fr'
}

// Langue de toute l'app. App se redessine en entier quand elle change (voir App.tsx).
export let lang: Lang = first()
export function saveLang(l: Lang) {
  lang = l
  try { localStorage.setItem(KEY, l) } catch { /* stockage indisponible */ }
}

export const t = (fr: string, es: string) => (lang === 'es' ? es : fr)
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`

const GENRES: Record<string, string> = { Drame: 'Drama', Romance: 'Romance', Fantastique: 'Fantasía', Comédie: 'Comedia', Crime: 'Crimen', Mystère: 'Misterio', Thriller: 'Suspense', Documentaire: 'Documental', Guerre: 'Bélica', Western: 'Wéstern', Animation: 'Animación', Familial: 'Familiar', Action: 'Acción', Horreur: 'Terror', Histoire: 'Historia', Aventure: 'Aventura', Musique: 'Música', 'Science-Fiction': 'Ciencia ficción', Téléfilm: 'Película de TV' }
const FACTS: Record<string, string> = { Tournage: 'Rodaje', Coulisses: 'Entre bastidores', Musique: 'Música', Casting: 'Reparto', Hommage: 'Homenaje', Production: 'Producción', Montage: 'Montaje', Image: 'Imagen', Scénario: 'Guion', Technique: 'Técnica', Lumière: 'Luz', Décor: 'Decorado', Censure: 'Censura', Origine: 'Origen', Son: 'Sonido', Préparation: 'Preparación', Récompense: 'Premio', Règles: 'Reglas' }
export const genreName = (g: string) => t(g, GENRES[g] ?? g)
export const factType = (f: string) => t(f, FACTS[f] ?? f)
