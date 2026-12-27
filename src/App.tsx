import { useEffect, useMemo, useState } from 'react'
import { awardInfo, COUNTRIES, countryName, loadFilms, useHash, useSaved, useSetting, topAward, type Data, type Film } from './lib'
import { LESSONS, type Lesson } from './data/lessons'
import Poster from './Poster'
import WorldMap from './WorldMap'

const PAGE = 24
const TYPES_ES: Record<string, string> = { Tournage: 'Rodaje', Coulisses: 'Entre bastidores', Musique: 'Música', Casting: 'Reparto', Hommage: 'Homenaje', Production: 'Producción', Montage: 'Montaje', Image: 'Imagen', Scénario: 'Guion', Technique: 'Técnica', Lumière: 'Luz', Décor: 'Decorado', Censure: 'Censura', Origine: 'Origen', Son: 'Sonido', Préparation: 'Preparación', Récompense: 'Premio', Règles: 'Reglas' }
const note = (f: Film) => (f.imdb ? `IMDb ${f.imdb.toFixed(1).replace('.', ',')}` : f.rt != null ? `RT ${f.rt} %` : '')

function Card({ film, seen, onSeen }: { film: Film; seen: boolean; onSeen?: () => void }) {
  const top = topAward(film)
  const badge = top && awardInfo(top.id)?.badge[top.won ? 'won' : 'nominated']
  const link = (
    <a className="card" href={`#film-${film.id}`}>
      <Poster film={film} />
      <b>{film.title}</b>
      <span>{countryName(film.country)}, {film.year}</span>
      <span className="note">{note(film)}{seen && ' · Vu'}</span>
      {badge && <span className={top.won ? 'prize won' : 'prize'}>{badge}</span>}
    </a>
  )
  return onSeen ? <div className="cell">{link}<button className="mark" aria-pressed={seen} aria-label={`${seen ? 'Pas encore vu' : 'Déjà vu'} : ${film.title}`} onClick={onSeen}>{seen ? 'Pas encore vu' : 'Déjà vu'}</button></div> : link
}

type Filters = { country: string; genre: string; decade: string; prize: string; sort: string }

function Explore({ data, seen, toggle, f, set }: { data: Data; seen: string[]; toggle: ReturnType<typeof useSaved>['toggle']; f: Filters; set: (f: Filters) => void }) {
  const [hide, setHide] = useSetting('cineterra.masquer', 'oui')
  const [last, setLast] = useState<Film | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const genres = useMemo(() => [...new Set(data.films.flatMap((x) => x.genres))].sort((a, b) => a.localeCompare(b, 'fr')), [data])
  const decades = useMemo(() => [...new Set(data.films.flatMap((x) => (x.year ? [Math.floor(x.year / 10) * 10] : [])))].sort((a, b) => b - a), [data])
  const score = (x: Film) => Math.max((x.imdb ?? 0) * 10, x.imdb ? 0 : x.rt ?? 0)
  const match = data.films
    .filter((x) => (!f.country || x.country === f.country) && (!f.genre || x.genres.includes(f.genre)) && (!f.prize || x.awards?.some((a) => a.won || f.prize === 'tous')) && (!f.decade || (x.year && Math.floor(x.year / 10) * 10 === +f.decade)))
    .sort((a, b) => (f.sort === 'rt' ? (b.rt ?? 0) - (a.rt ?? 0) : f.sort === 'new' ? (b.year ?? 0) - (a.year ?? 0) : score(b) - score(a)))
  const list = hide === 'oui' ? match.filter((x) => !seen.includes(x.id)) : match
  const hidden = match.length - list.length
  const mark = (x: Film) => { setLast(seen.includes(x.id) ? null : x); toggle('seen', x.id) }
  const change = (p: Partial<Filters>) => { set({ ...f, ...p }); setLimit(PAGE) }
  const surprise = () => {
    const fresh = list.filter((x) => !seen.includes(x.id)), pool = fresh.length ? fresh : list
    if (pool.length) location.hash = `film-${pool[Math.floor(Math.random() * pool.length)].id}`
  }
  const active = f.country || f.genre || f.decade || f.prize
  return (
    <>
      <section className="hero">
        <h1>Où va-t-on ce soir&nbsp;?</h1>
        <WorldMap active={f.country} onPick={(c) => change({ country: c === f.country ? '' : c })} />
        <div className="chips" role="group" aria-label="Pays">
          <button aria-pressed={!f.country} onClick={() => change({ country: '' })}>Partout</button>
          {COUNTRIES.map((c) => <button key={c.code} aria-pressed={f.country === c.code} onClick={() => change({ country: f.country === c.code ? '' : c.code })}>{c.name}</button>)}
        </div>
      </section>
      <section className="wrap">
        <div className="filters">
          <label>Genre<select id="genre" value={f.genre} onChange={(e) => change({ genre: e.target.value })}><option value="">Tous</option>{genres.map((g) => <option key={g}>{g}</option>)}</select></label>
          <label>Époque<select id="decade" value={f.decade} onChange={(e) => change({ decade: e.target.value })}><option value="">Toutes</option>{decades.map((d) => <option key={d} value={d}>Années {d}</option>)}</select></label>
          <label>Prix<select id="prize" value={f.prize} onChange={(e) => change({ prize: e.target.value })}><option value="">Peu importe</option><option value="gagne">Films primés</option><option value="tous">Primés ou nommés</option></select></label>
          <label>Trier par<select id="sort" value={f.sort} onChange={(e) => change({ sort: e.target.value })}><option value="note">Meilleure note</option><option value="rt">Rotten Tomatoes</option><option value="new">Plus récents</option></select></label>
        </div>
        <button className="main" onClick={surprise} disabled={!list.length}>Surprends-moi</button>
        <h2>{list.length} film{list.length > 1 ? 's' : ''}{f.country && `, ${countryName(f.country)}`}</h2>
        {data.demo && <p className="small">Sélection de départ. Les notes IMDb et les affiches arriveront avec les clés TMDB et OMDb.</p>}
        <label className="check"><input id="hide" type="checkbox" checked={hide === 'oui'} onChange={(e) => setHide(e.target.checked ? 'oui' : 'non')} />Masquer les films déjà vus{hidden > 0 && ` (${hidden})`}</label>
        {!list.length && <p>{hidden ? 'Tu as déjà tout vu ici.' : 'Aucun film ne correspond.'} {active && <button className="link" onClick={() => change({ country: '', genre: '', decade: '', prize: '' })}>Effacer les filtres</button>}</p>}
        <div className="grid">{list.slice(0, limit).map((x) => <Card key={x.id} film={x} seen={seen.includes(x.id)} onSeen={() => mark(x)} />)}</div>
        {last && seen.includes(last.id) && <div className="undo" role="status"><span>{last.title} est dans ton passeport.</span><button className="link" onClick={() => mark(last)}>Annuler</button></div>}
        {list.length > limit && <button className="ghost" onClick={() => setLimit(limit + PAGE)}>Voir plus de films</button>}
      </section>
    </>
  )
}

function FilmPage({ film, films, saved, toggle }: { film: Film; films: Film[] } & Pick<ReturnType<typeof useSaved>, 'saved' | 'toggle'>) {
  const [lang, setLang] = useSetting('cineterra.langue', 'fr')
  const es = lang === 'es' ? film.es : undefined
  const t = es ?? { title: film.title, synopsis: film.synopsis, facts: film.facts.map((x) => x.text), watch: film.watch }
  const seen = saved.seen.includes(film.id), later = saved.later.includes(film.id)
  const lesson = LESSONS.find((l) => l.films.includes(film.id))
  const near = films.filter((x) => x.id !== film.id && !saved.seen.includes(x.id))
    .map((x) => ({ x, s: x.genres.filter((g) => film.genres.includes(g)).length + (x.country === film.country ? 2 : 0) }))
    .sort((a, b) => b.s - a.s).slice(0, 4)
  const q = encodeURIComponent(`${film.originalTitle} ${film.year ?? ''} trailer`)
  return (
    <article className="wrap film">
      <a className="back" href="#explorer">Retour aux films</a>
      <div className="top">
        <Poster film={film} big />
        <div>
          <h1 lang={lang}>{t.title}</h1>
          {film.originalTitle !== t.title && <p className="orig">{film.originalTitle}</p>}
          <p>{[countryName(film.country), film.year, film.runtime && `${film.runtime} min`].filter(Boolean).join(', ')}<br />{film.genres.join(', ')}</p>
          <dl className="scores">
            <div><dt>IMDb</dt><dd>{film.imdb ? film.imdb.toFixed(1).replace('.', ',') : <small>à venir</small>}</dd></div>
            <div><dt>Rotten Tomatoes</dt><dd>{film.rt != null ? `${film.rt} %` : <small>pas de note</small>}</dd></div>
          </dl>
        </div>
      </div>
      <div className="acts">
        <button className="main" aria-pressed={seen} onClick={() => toggle('seen', film.id)}>{seen ? 'Vu, dans ton passeport' : 'Je l’ai vu'}</button>
        {!seen && <button className="ghost" aria-pressed={later} onClick={() => toggle('later', film.id)}>{later ? 'Dans ta liste' : 'À voir plus tard'}</button>}
      </div>
      <div className="lang" role="group" aria-label="Langue de la fiche">{[['fr', 'Français'], ['es', 'Español']].map(([k, n]) => <button key={k} lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{n}</button>)}</div>
      <p className="syn" lang={lang}>{t.synopsis || (es ? 'Todavía no hay resumen en español.' : 'Pas encore de résumé en français.')}</p>
      <p className="small">{film.director && <>Réalisation : {film.director}. </>}{film.cinematographer && <>Image : {film.cinematographer}.</>}</p>
      <p className="links">
        <a target="_blank" rel="noopener" href={film.trailer ? `https://www.youtube.com/watch?v=${film.trailer}` : `https://www.youtube.com/results?search_query=${q}`}>Bande-annonce</a>
        <a target="_blank" rel="noopener" href={`https://letterboxd.com/imdb/${film.imdbId}`}>Letterboxd</a>
        <a target="_blank" rel="noopener" href={`https://www.imdb.com/title/${film.imdbId}/`}>IMDb</a>
      </p>
      {!!film.awards?.length && <section lang={lang}>
        <h2>{es ? 'Sus premios, en contexto' : 'Ses prix, en contexte'}</h2>
        <ul className="awards">{film.awards.map((a) => {
          const x = awardInfo(a.id)?.[es ? 'es' : 'fr']
          return x && <li key={a.id} className={a.won ? 'won' : ''}>
            <b>{x.name}</b><span>{a.won ? (es ? 'Ganadora' : 'Gagné') : es ? 'Nominada' : 'Nommé'}{a.year && `, ${a.year}`}</span>
            <p>{x.why}{!a.won && ` ${x.nominated}`}</p>
          </li>
        })}</ul>
        <p className="small">{es ? 'Ganadoras y nominadas según ' : 'Gagnants et nommés d’après '}<a target="_blank" rel="noopener" href="https://www.wikidata.org/">Wikidata</a></p>
      </section>}
      {t.facts.length > 0 && <section lang={lang}>
        <h2>{es ? '¿Lo sabías?' : <>Le savais-tu&nbsp;?</>}</h2>
        <ul className="facts">{t.facts.map((x, i) => <li key={x}><b>{es ? TYPES_ES[film.facts[i]?.type] ?? '' : film.facts[i].type}</b>{x}</li>)}</ul>
        {film.source && <p className="small">{es ? 'Fuente: ' : 'Source : '}<a target="_blank" rel="noopener" href={film.source}>{film.source.includes('wikidata') ? 'Wikidata' : es ? 'Wikipedia' : 'article Wikipédia du film'}</a></p>}
      </section>}
      {t.watch.length > 0 && <section className="look" lang={lang}><h2>{es ? 'Fíjate mientras la ves' : 'À remarquer en regardant'}</h2><ul>{t.watch.map((x) => <li key={x}>{x}</li>)}</ul></section>}
      {lesson && <p><a href={`#lecon-${lesson.id}`}>Leçon liée : {lesson.title}</a></p>}
      {near.length > 0 && <section><h2>Dans le même esprit</h2><div className="grid">{near.map(({ x }) => <Card key={x.id} film={x} seen={false} />)}</div></section>}
    </article>
  )
}

function LessonBlock({ l, films, seen, open }: { l: Lesson; films: Film[]; seen: string[]; open: boolean }) {
  const [pick, setPick] = useState<number | null>(null)
  return (
    <details open={open} id={l.id}>
      <summary><b>{l.title}</b><span>{l.when}</span></summary>
      <p>{l.idea}</p>
      <h3>À repérer</h3>
      <ul>{l.spot.map((s) => <li key={s}>{s}</li>)}</ul>
      <div className="grid">{l.films.flatMap((id) => films.filter((f) => f.id === id)).map((f) => <Card key={f.id} film={f} seen={seen.includes(f.id)} />)}</div>
      <p className="small">Pour continuer : {l.more}</p>
      <div className="quiz">
        <h3>{l.quiz.q}</h3>
        {l.quiz.options.map((o, i) => <button key={o} disabled={pick !== null} className={pick === null ? '' : i === l.quiz.answer ? 'good' : i === pick ? 'bad' : ''} onClick={() => setPick(i)}>{o}</button>)}
        <p aria-live="polite">{pick !== null && `${pick === l.quiz.answer ? 'Exact.' : `La réponse était « ${l.quiz.options[l.quiz.answer]} ».`} ${l.quiz.why}`}</p>
      </div>
    </details>
  )
}

function Backup({ saved, restore }: Pick<ReturnType<typeof useSaved>, 'saved' | 'restore'>) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const copy = async () => {
    const code = JSON.stringify(saved)
    try { await navigator.clipboard.writeText(code); setMsg('Copié. Colle ce texte dans une note ou un courriel à toi-même.') }
    catch { setText(code); setMsg('Copie le texte ci-dessous et garde-le.') }
  }
  return (
    <details className="backup">
      <summary><b>Sauvegarder mon passeport</b><span>Pour changer d’appareil ou ne rien perdre</span></summary>
      <button className="main" onClick={copy}>Copier ma sauvegarde</button>
      <label htmlFor="backup">Restaurer une sauvegarde</label>
      <textarea id="backup" rows={3} value={text} placeholder="Colle ici le texte copié" onChange={(e) => setText(e.target.value)} />
      <button className="ghost" disabled={!text.trim()} onClick={() => setMsg(restore(text) ? 'Passeport restauré.' : 'Ce texte n’est pas une sauvegarde CineTerra.')}>Restaurer</button>
      <p role="status">{msg}</p>
    </details>
  )
}

function Passport({ films, saved, restore }: { films: Film[] } & Pick<ReturnType<typeof useSaved>, 'saved' | 'restore'>) {
  const get = (ids: string[]) => ids.flatMap((id) => films.filter((f) => f.id === id))
  const seen = get(saved.seen), later = get(saved.later)
  const codes = [...new Set(seen.map((f) => f.country))]
  return (
    <>
      <section className="hero">
        <h1>{codes.length ? `${codes.length} pays visité${codes.length > 1 ? 's' : ''}` : 'Ton passeport est vide'}</h1>
        <WorldMap lit={codes} />
        <p>{codes.length ? `${seen.length} film${seen.length > 1 ? 's' : ''} vu${seen.length > 1 ? 's' : ''}. Il te reste ${COUNTRIES.length - codes.length} pays.` : 'Marque un film comme vu pour recevoir ton premier tampon.'}</p>
      </section>
      <section className="wrap">
        <div className="stamps">{COUNTRIES.map((c) => { const n = seen.filter((f) => f.country === c.code).length; return <div key={c.code} className={n ? 'got' : ''}><b>{c.name}</b><span>{n ? `${n} film${n > 1 ? 's' : ''}` : 'à découvrir'}</span></div> })}</div>
        {later.length > 0 && <><h2>À voir plus tard</h2><div className="grid">{later.map((f) => <Card key={f.id} film={f} seen={false} />)}</div></>}
        {seen.length > 0 && <><h2>Films vus</h2><div className="grid">{seen.map((f) => <Card key={f.id} film={f} seen />)}</div></>}
        <p className="small">Le passeport est enregistré dans ce navigateur, sur cet appareil.</p>
        <Backup saved={saved} restore={restore} />
      </section>
    </>
  )
}

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState(false)
  const [filters, setFilters] = useState<Filters>({ country: '', genre: '', decade: '', prize: '', sort: 'note' })
  const hash = useHash()
  const store = useSaved()
  useEffect(() => { loadFilms().then(setData, () => setError(true)) }, [])
  const lessonId = hash.startsWith('lecon-') ? hash.slice(6) : ''
  useEffect(() => { if (lessonId && data) document.getElementById(lessonId)?.scrollIntoView() }, [lessonId, data])

  const film = data?.films.find((f) => `film-${f.id}` === hash)
  const tab = lessonId || hash === 'apprendre' ? 'apprendre' : hash === 'passeport' ? 'passeport' : 'explorer'
  return (
    <>
      <header><a href="#explorer" className="logo">CineTerra</a>
        <nav>{[['explorer', 'Explorer'], ['apprendre', 'Apprendre'], ['passeport', 'Passeport']].map(([id, t]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}>{t}</a>)}</nav>
      </header>
      <main>
        {error && <p className="wrap">Les films ne se chargent pas. Recharge la page.</p>}
        {!data && !error && <p className="wrap">Chargement des films…</p>}
        {data && (film ? <FilmPage key={film.id} film={film} films={data.films} saved={store.saved} toggle={store.toggle} />
          : tab === 'apprendre' ? <section className="wrap learn"><h1>Apprends à regarder</h1><p>Six courants, ce qui les rend uniques et les films pour commencer.</p>{LESSONS.map((l, i) => <LessonBlock key={l.id + lessonId} l={l} films={data.films} seen={store.saved.seen} open={lessonId ? l.id === lessonId : i === 0} />)}</section>
          : tab === 'passeport' ? <Passport films={data.films} saved={store.saved} restore={store.restore} />
          : <Explore data={data} seen={store.saved.seen} toggle={store.toggle} f={filters} set={setFilters} />)}
      </main>
      <footer className="small">Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB. Notes via OMDb. Fun facts d’après Wikipédia (CC BY-SA) et Wikidata.</footer>
    </>
  )
}
