import { useMemo, useState } from 'react'
import { genreName, t } from './i18n'
import { countriesOf, filmTitle, type Film } from './lib'
import MaxTime, { fits } from './MaxTime'
import { PERIODS, periodOf, regionOfFilm, solid, varied, type Ratings, type Scored, type Taste } from './taste'
import { regionName, REGIONS } from './WorldMap'

const NEEDED = 3

export function Rate({ value, onRate, label }: { value?: number; onRate: (n: number) => void; label: string }) {
  return (
    <div className="rate" role="group" aria-label={label}>
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <button key={n} aria-pressed={value === n} className={value && n <= value ? 'full' : ''} onClick={() => onRate(n)}>{n}</button>)}
    </div>
  )
}

const periodName = (i: number) => i === 0 ? t('Avant 1960', 'Antes de 1960') : i === PERIODS.length - 1 ? t('Depuis 2020', 'Desde 2020') : i > 2 ? t(`Années ${PERIODS[i][0]}`, `Años ${PERIODS[i][0]}`) : `${PERIODS[i][0]}-${PERIODS[i][1]}`

type Props = { max: number; onMax: (n: number) => void; films: Film[]; taste: Taste; ratings: Ratings; seen: string[]; later: string[]; onRate: (id: string, n: number) => void; card: (f: Film, note?: string) => React.ReactNode }

export default function ForYou({ max, onMax, films, taste, ratings, seen, later, onRate, card }: Props) {
  const [axis, setAxis] = useState<'place' | 'time'>('place')
  const [cell, setCell] = useState<{ genre: string; col: number } | null>(null)
  const [passed, setPassed] = useState<string[]>([])
  const byId = useMemo(() => new Map(films.map((f) => [f.id, f])), [films])
  const count = Object.keys(ratings).filter((id) => byId.has(id)).length

  // Pour démarrer : des films très connus, de pays différents.
  const starters = useMemo(() => {
    const used = new Set<string>()
    return [...films].sort((a, b) => (b.imdbVotes ?? 0) - (a.imdbVotes ?? 0)).filter((f) => { const c = countriesOf(f)[0]; if (used.has(c)) return false; used.add(c); return true })
  }, [films])
  const toRate = [...seen.flatMap((id) => byId.get(id) ?? []), ...starters].filter((f, i, all) => !ratings[f.id] && !passed.includes(f.id) && all.indexOf(f) === i).slice(0, 4)

  const scored = useMemo(() => count >= NEEDED ? taste.scores(ratings, new Set([...seen, ...Object.keys(ratings)])).filter((x) => fits(x.film, max)) : [], [taste, ratings, seen, count, max])
  const colOf = (f: Film) => axis === 'time' ? periodOf(f) : REGIONS.indexOf(regionOfFilm(f) as never)
  const cols = axis === 'time' ? PERIODS.map((_, i) => periodName(i)) : REGIONS.map((r) => r === 'north' ? t('Am. Nord', 'Am. Norte') : r === 'south' ? t('Am. Sud', 'Am. Sur') : regionName(r))

  // La matrice : styles en lignes, régions ou époques en colonnes. Une case vaut la moyenne de ses 3 meilleurs films.
  const matrix = useMemo(() => {
    const cells = new Map<string, number[]>()
    for (const x of scored) for (const g of x.film.genres) { const k = `${g}|${colOf(x.film)}`, l = cells.get(k) ?? []; if (l.length < 3) { l.push(x.score); cells.set(k, l) } }
    const mean = (l?: number[]) => l?.length ? l.reduce((a, b) => a + b, 0) / l.length : null
    const genres = [...new Set(scored.flatMap((x) => x.film.genres))].filter((g) => g !== 'Téléfilm')
    const rows = genres.map((g) => ({ g, v: cols.map((_, c) => mean(cells.get(`${g}|${c}`))) })).map((r) => ({ ...r, top: Math.max(...r.v.map((x) => x ?? -9)) })).sort((a, b) => b.top - a.top).slice(0, 8)
    const all = rows.flatMap((r) => r.v.filter((x): x is number => x !== null)), lo = Math.min(...all), hi = Math.max(...all)
    return rows.map((r) => ({ g: r.g, v: r.v.map((x) => x === null ? null : (x - lo) / (hi - lo || 1)) }))
  }, [scored, axis, cols.join()])

  const why = (x: Scored) => { const f = byId.get(x.because); return f && t(`Parce que tu as mis ${ratings[f.id]} à ${filmTitle(f)}`, `Porque le pusiste un ${ratings[f.id]} a ${filmTitle(f)}`) }
  const inCell = cell && scored.filter((x) => x.film.genres.includes(cell.genre) && colOf(x.film) === cell.col)
  const picks = varied(inCell ?? scored, 8, inCell ? 4 : 2)
  const knownPlaces = new Set([...seen, ...Object.keys(ratings)].flatMap((id) => { const f = byId.get(id); return f ? countriesOf(f) : [] }))
  const fresh = varied(scored.filter((x) => solid(x.film) >= 7 && !countriesOf(x.film).some((c) => knownPlaces.has(c)) && !picks.includes(x)), 4, 1)

  return (
    <section className="wrap foryou">
      <h1>{t('Pour toi', 'Para ti')}</h1>
      {count < NEEDED
        ? <p>{t(`Note ${NEEDED} films que tu connais pour recevoir des suggestions.`, `Puntúa ${NEEDED} películas que conozcas para recibir sugerencias.`)} <b>{count} / {NEEDED}</b></p>
        : <p>{t(`D'après tes ${count} notes. Plus tu notes, plus c'est précis.`, `Según tus ${count} notas. Cuantas más pongas, más preciso será.`)}</p>}

      {count >= NEEDED && <>
        <MaxTime value={max} onChange={onMax} />
        <h2>{t('Ta matrice de goûts', 'Tu matriz de gustos')}</h2>
        <div className="row" role="group" aria-label={t('Colonnes de la matrice', 'Columnas de la matriz')}>
          <button aria-pressed={axis === 'place'} onClick={() => { setAxis('place'); setCell(null) }}>{t('Style et région', 'Estilo y región')}</button>
          <button aria-pressed={axis === 'time'} onClick={() => { setAxis('time'); setCell(null) }}>{t('Style et époque', 'Estilo y época')}</button>
        </div>
        <p className="small">{t('Plus la case est claire, plus ça devrait te plaire. Touche une case pour voir ses films.', 'Cuanto más clara la casilla, más debería gustarte. Toca una para ver sus películas.')}</p>
        <div className="scroll"><table className="matrix">
          <thead><tr><td />{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{matrix.map((r) => <tr key={r.g}><th scope="row">{genreName(r.g)}</th>{r.v.map((v, c) => {
            const on = cell?.genre === r.g && cell.col === c
            return <td key={c}>{v === null ? <i /> : <button aria-pressed={on} aria-label={`${genreName(r.g)}, ${cols[c]} : ${Math.round(v * 100)} %`} style={{ background: `color-mix(in srgb, #ffd9d2 ${Math.round(v * 100)}%, #5a0a21)`, color: v > 0.5 ? '#2b0613' : '#fff0ee' }} onClick={() => setCell(on ? null : { genre: r.g, col: c })}>{Math.round(v * 100)}</button>}</td>
          })}</tr>)}</tbody>
        </table></div>
        <h2>{cell ? `${genreName(cell.genre)}, ${cols[cell.col]}` : t('Tes suggestions', 'Tus sugerencias')}</h2>
        {cell && <button className="link" onClick={() => setCell(null)}>{t('Revenir à toutes les suggestions', 'Volver a todas las sugerencias')}</button>}
        <div className="grid">{picks.map((x) => <div key={x.film.id}>{card(x.film, why(x))}</div>)}</div>
        {!cell && fresh.length > 0 && <><h2>{t('Pour changer d’air', 'Para cambiar de aires')}</h2><p className="small">{t('Proches de tes goûts, mais dans des pays que tu n’as pas encore explorés.', 'Cerca de tus gustos, pero en países que aún no has explorado.')}</p>
          <div className="grid">{fresh.map((x) => <div key={x.film.id}>{card(x.film, why(x))}</div>)}</div></>}
      </>}

      <h2>{t('Noter des films', 'Puntuar películas')}</h2>
      <p className="small">{t('Tes notes restent sur cet appareil. Un film noté compte comme vu.', 'Tus notas se quedan en este dispositivo. Una película puntuada cuenta como vista.')}</p>
      <ul className="torate">{toRate.map((f) => <li key={f.id}>
        <div><b><a href={`#film-${f.id}`}>{filmTitle(f)}</a></b> {f.year}{later.includes(f.id) && ` · ${t('dans ta wishlist', 'en tu wishlist')}`}</div>
        <Rate label={`${t('Ta note pour', 'Tu nota para')} ${filmTitle(f)}`} onRate={(n) => onRate(f.id, n)} />
        <button className="link" onClick={() => setPassed([...passed, f.id])}>{t('Je ne l’ai pas vu', 'No la he visto')}</button>
      </li>)}</ul>
    </section>
  )
}
