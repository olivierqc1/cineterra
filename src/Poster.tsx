import { t } from './i18n'
import { filmTitle, type Film } from './lib'

const SETS = [
  ['#ff5436', '#2b0613', '#ffd9d2'], ['#f7a9bd', '#7d1030', '#fff3f5'], ['#1f6f78', '#ffd9d2', '#0d3338'],
  ['#ffc7b8', '#c42a1a', '#2b0613'], ['#7d1030', '#f7a9bd', '#ff5436'], ['#e8e4f0', '#4b2a73', '#ff5436'],
]
const seed = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)

// Affiche officielle si TMDB l'a fournie, sinon une composition abstraite.
export default function Poster({ film, big }: { film: Film; big?: boolean }) {
  if (film.poster) return <img className="poster" loading="lazy" alt={`${t('Affiche de', 'Cartel de')} ${filmTitle(film)}`} src={`https://image.tmdb.org/t/p/${big ? 'w500' : 'w342'}${film.poster}`} />
  const n = seed(film.id), [bg, a, b] = SETS[n % SETS.length], k = (n >> 4) % 5, x = 60 + (n >> 7) % 80
  return (
    <div className="poster made" style={{ background: bg, color: a }} aria-hidden="true">
      <svg viewBox="0 0 200 180" preserveAspectRatio="xMidYMin slice">
        {k === 0 && <><circle cx={x} cy="80" r="62" fill={a} /><rect y="80" width="200" height="100" fill={b} /></>}
        {k === 1 && [0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * 42 - 4} y={150 - i * 30} width="30" height="200" fill={i % 2 ? b : a} />)}
        {k === 2 && [80, 58, 36, 14].map((r, i) => <circle key={r} cx={x} cy="90" r={r} fill={i % 2 ? bg : i ? b : a} />)}
        {k === 3 && <><path d={`M0 180 L${x} 30 L200 180Z`} fill={a} /><circle cx={200 - x / 2} cy="50" r="22" fill={b} /></>}
        {k === 4 && <><path d="M0 0H200L100 180Z" fill={b} /><circle cx="100" cy="70" r="34" fill={a} /></>}
      </svg>
      <span>{filmTitle(film)}</span>
    </div>
  )
}
