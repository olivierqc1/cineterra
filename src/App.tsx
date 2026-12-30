import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { awardInfo, COUNTRIES, countriesOf, countryName, cultureIntro, cultureLinks, cultureOf, CULTURES, culturesIn, cultureText, isDiscovery, plain, filmTitle, loadFilms, useHash, useSaved, useSetting, topAward, type Data, type Film } from './lib'
import { factType, genreName, lang, plural, saveLang, t, type Lang } from './i18n'
import { lessonsIn, type Lesson } from './data/lessons'
import ForYou, { Rate } from './ForYou'
import MaxTime, { duration, fits } from './MaxTime'
import Poster from './Poster'
import { essentials, solid, Taste } from './taste'
import Wishlist from './Wishlist'
import WorldMap, { regionName, regionOf, REGIONS, type Region } from './WorldMap'

const PAGE = 24
const films_ = (n: number) => plural(n, t('film', 'película'), t('films', 'películas'))
const note = (f: Film) => (f.imdb ? `IMDb ${f.imdb.toFixed(1).replace('.', ',')}` : f.rt != null ? `RT ${f.rt} %` : '')

// Le cœur de chaque affiche, sans faire passer la wishlist par toutes les pages.
const Wish = createContext<{ ids: string[]; toggle: (id: string) => void }>({ ids: [], toggle: () => {} })

const Heart = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.2 12.9a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>

function Card({ film, seen, onSeen, why }: { film: Film; seen: boolean; onSeen?: () => void; why?: string }) {
  const wish = useContext(Wish), wished = wish.ids.includes(film.id)
  const top = topAward(film)
  const badge = top && awardInfo(top.id)?.[lang === 'es' ? 'badgeEs' : 'badge'][top.won ? 'won' : 'nominated']
  const culture = cultureOf(film)
  const markText = seen ? t('Pas encore vu', 'Aún no la he visto') : t('Déjà vu', 'Ya la he visto')
  const link = (<div className="holder">
    <a className="card" href={`#film-${film.id}`}>
      <Poster film={film} />
      <b>{filmTitle(film)}</b>
      <span>{culture ? `${countryName(culture.country)} (${cultureText(culture).name.split(' (')[0]})` : countryName(countriesOf(film)[0])}, {film.year}</span>
      <span className="note">{[note(film), film.runtime && duration(film.runtime)].filter(Boolean).join(' · ')}{seen && ` · ${t('Vu', 'Vista')}`}</span>
      {why && <span className="because">{why}</span>}
      {isDiscovery(film) && <span className="prize">{t('Découverte : peu de votes', 'Descubrimiento: pocos votos')}</span>}
      {badge && <span className={top.won ? 'prize won' : 'prize'}>{badge}</span>}
    </a>
    {!seen && <button className="heart" aria-pressed={wished} aria-label={`${wished ? t('Retirer de la wishlist', 'Quitar de la wishlist') : t('Ajouter à la wishlist', 'Añadir a la wishlist')} : ${filmTitle(film)}`} onClick={() => wish.toggle(film.id)}><Heart on={wished} /></button>}
  </div>)
  return onSeen ? <div className="cell">{link}<button className="mark" aria-pressed={seen} aria-label={`${markText}: ${filmTitle(film)}`} onClick={onSeen}>{markText}</button></div> : link
}

function CultureWhy({ c }: { c: (typeof CULTURES)[number] }) {
  const x = cultureText(c)
  return <div className="why"><b>{x.name}{t(' : pourquoi cette distinction ?', ': ¿por qué esta distinción?')}</b><p>{x.why}</p><a target="_blank" rel="noopener" href={c.source}>{t('En savoir plus', 'Más información')}</a></div>
}

type Filters = { country: string; culture: string; genre: string; decade: string; prize: string; max: number; sort: string }

function Explore({ data, seen, toggle, f, set }: { data: Data; seen: string[]; toggle: ReturnType<typeof useSaved>['toggle']; f: Filters; set: (f: Filters) => void }) {
  const [hide, setHide] = useSetting('cineterra.masquer', 'oui')
  const [level, setLevel] = useSetting('cineterra.selection', 'top')
  const [trio, setTrio] = useState<Film[]>([])
  const trioRef = useRef<HTMLElement>(null)
  const [last, setLast] = useState<Film | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const [region, setRegion] = useState<Region | null>(regionOf(f.country) ?? null)
  const [find, setFind] = useState('')
  const results = useRef<HTMLHeadingElement>(null)
  const count = useMemo(() => { const m = new Map<string, number>(); for (const x of data.films) for (const c of countriesOf(x)) m.set(c, (m.get(c) ?? 0) + 1); return m }, [data])
  const lit = useMemo(() => new Set(count.keys()), [count])
  const local = f.country ? culturesIn(f.country) : []
  const chosen = local.find((c) => c.id === f.culture)
  const perCulture = useMemo(() => { const m = new Map<string, number>(); for (const x of data.films) { const c = cultureOf(x); if (c) m.set(c.id, (m.get(c.id) ?? 0) + 1) } return m }, [data])
  const found = find.trim() ? CULTURES.filter((c) => plain(cultureText(c).name).includes(plain(find.trim()))) : []
  const names = COUNTRIES.filter((c) => (find ? plain(countryName(c.code)).includes(plain(find.trim())) : c.region === region))
    .sort((a, b) => Number(lit.has(b.code)) - Number(lit.has(a.code)) || countryName(a.code).localeCompare(countryName(b.code), lang))
  const genres = useMemo(() => [...new Set(data.films.flatMap((x) => x.genres))].sort((a, b) => genreName(a).localeCompare(genreName(b), lang)), [data, lang])
  const decades = useMemo(() => [...new Set(data.films.flatMap((x) => (x.year ? [Math.floor(x.year / 10) * 10] : [])))].sort((a, b) => b - a), [data])
  const top = useMemo(() => essentials(data.films), [data])
  const wide = data.films
    .filter((x) => fits(x, f.max) && (!f.country || countriesOf(x).includes(f.country)) && (!f.culture || cultureOf(x)?.id === f.culture) && (!f.genre || x.genres.includes(f.genre)) && (!f.prize || x.awards?.some((a) => a.won || f.prize === 'tous')) && (!f.decade || (x.year && Math.floor(x.year / 10) * 10 === +f.decade)))
    .sort((a, b) => (f.sort === 'rt' ? (b.rt ?? 0) - (a.rt ?? 0) : f.sort === 'new' ? (b.year ?? 0) - (a.year ?? 0) : solid(b) - solid(a)))
  const best = wide.filter((x) => top.has(x.id))
  const match = level === 'top' && best.length ? best : wide
  const list = hide === 'oui' ? match.filter((x) => !seen.includes(x.id)) : match
  const hidden = match.length - list.length
  const mark = (x: Film) => { setLast(seen.includes(x.id) ? null : x); toggle('seen', x.id) }
  const change = (p: Partial<Filters>) => { set({ ...f, ...p }); setLimit(PAGE); setTrio([]) }
  const pick = (country: string, culture = '') => { change({ country, culture }); if (country) setRegion(regionOf(country) ?? null) }
  const surprise = () => {
    // Trois films au hasard, de pays différents si possible, sans redonner les trois précédents.
    const unseen = list.filter((x) => !seen.includes(x.id)), other = unseen.filter((x) => !trio.includes(x))
    const pool = [...(other.length >= 3 ? other : unseen.length ? unseen : list)]
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]] }
    const out: Film[] = []
    for (const x of pool) if (out.length < 3 && !out.some((o) => countriesOf(o)[0] === countriesOf(x)[0])) out.push(x)
    for (const x of pool) if (out.length < 3 && !out.includes(x)) out.push(x)
    setTrio(out)
    requestAnimationFrame(() => trioRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }
  const active = f.country || f.genre || f.decade || f.prize || f.max
  return (
    <>
      <section className="hero">
        <h1>{lang === 'es' ? '¿Adónde vamos esta noche?' : <>Où <span className="nb">va-t-on</span> ce soir&nbsp;?</>}</h1>
        <WorldMap lit={lit} active={f.country} region={region} culture={f.culture} onCulture={(id) => change({ culture: id })} onPick={(c) => pick(c === f.country ? '' : c)} onRegion={setRegion} />
        <p className="where" aria-live="polite">
          {f.country ? <><b>{countryName(f.country)}</b><button className="link" onClick={() => results.current?.scrollIntoView({ behavior: 'smooth' })}>{count.get(f.country) ? films_(count.get(f.country)!) : t('Aucun film pour l’instant', 'Ninguna película por ahora')}</button></>
            : region ? t('Touche un pays.', 'Toca un país.') : t('Touche la carte pour choisir un pays.', 'Toca el mapa para elegir un país.')}
        </p>
        {local.length > 0 && <div className="cultures">
          <p>{cultureIntro(f.country)}</p>
          <div className="row" role="group" aria-label={t('Cinémas de ce pays', 'Cines de este país')}>
            <button aria-pressed={!chosen} onClick={() => change({ culture: '' })}>{t('Tous', 'Todos')}</button>
            {local.map((c) => <button key={c.id} aria-pressed={c.id === f.culture} onClick={() => change({ culture: c.id === f.culture ? '' : c.id })}>{cultureText(c).name} ({perCulture.get(c.id) ?? 0})</button>)}
          </div>
          {chosen && <CultureWhy c={chosen} />}
        </div>}
        {cultureLinks(f.country).length > 0 && <p>{t('Voir aussi :', 'Ver también:')} {cultureLinks(f.country).map((c) => <button key={c} className="link see" onClick={() => pick(c)}>{countryName(c)}</button>)}</p>}
        <div className="chips" role="group" aria-label={t('Régions', 'Regiones')}>
          <button aria-pressed={!region} onClick={() => { setRegion(null); pick('') }}>{t('Monde', 'Mundo')}</button>
          {REGIONS.map((r) => <button key={r} aria-pressed={region === r} onClick={() => { setRegion(r); if (f.country && regionOf(f.country) !== r) pick('') }}>{regionName(r)}</button>)}
        </div>
        <input id="find" className="find" type="search" autoComplete="off" value={find} onChange={(e) => setFind(e.target.value)} placeholder={t('Chercher : Kenya, Québec, Bollywood…', 'Buscar: Kenia, Quebec, Bollywood…')} aria-label={t('Chercher un pays', 'Buscar un país')} />
        {(region || find) && <div className="chips" role="group" aria-label={t('Pays', 'País')}>
          {names.map((c) => <button key={c.code} aria-pressed={f.country === c.code} className={lit.has(c.code) ? '' : 'none'} onClick={() => { pick(f.country === c.code ? '' : c.code); setFind('') }}>{countryName(c.code)}</button>)}
          {found.map((c) => <button key={c.id} onClick={() => { pick(c.country, c.id); setFind('') }}>{cultureText(c).name}</button>)}
          {!names.length && !found.length && <span>{t('Aucun pays trouvé.', 'Ningún país encontrado.')}</span>}
        </div>}
      </section>
      <section className="wrap">
        <div className="filters">
          <label>{t('Genre', 'Género')}<select id="genre" value={f.genre} onChange={(e) => change({ genre: e.target.value })}><option value="">{t('Tous', 'Todos')}</option>{genres.map((g) => <option key={g} value={g}>{genreName(g)}</option>)}</select></label>
          <label>{t('Époque', 'Época')}<select id="decade" value={f.decade} onChange={(e) => change({ decade: e.target.value })}><option value="">{t('Toutes', 'Todas')}</option>{decades.map((d) => <option key={d} value={d}>{t('Années', 'Años')} {d}</option>)}</select></label>
          <label>{t('Prix', 'Premios')}<select id="prize" value={f.prize} onChange={(e) => change({ prize: e.target.value })}><option value="">{t('Peu importe', 'Da igual')}</option><option value="gagne">{t('Films primés', 'Premiadas')}</option><option value="tous">{t('Primés ou nommés', 'Premiadas o nominadas')}</option></select></label>
          <label>{t('Trier par', 'Ordenar por')}<select id="sort" value={f.sort} onChange={(e) => change({ sort: e.target.value })}><option value="note">{t('Meilleure note', 'Mejor nota')}</option><option value="rt">Rotten Tomatoes</option><option value="new">{t('Plus récents', 'Más recientes')}</option></select></label>
        </div>
        <MaxTime value={f.max} onChange={(max) => change({ max })} />
        <button className="main wide" onClick={surprise} disabled={!list.length}>{trio.length ? t('Trois autres films', 'Otras tres películas') : t('Surprends-moi : 3 films', 'Sorpréndeme: 3 películas')}</button>
        {trio.length > 0 && <section className="trio" ref={trioRef} aria-live="polite">
          <h2>{t('Pour ce soir', 'Para esta noche')}</h2>
          <div className="grid">{trio.map((x) => <Card key={x.id} film={x} seen={seen.includes(x.id)} />)}</div>
        </section>}
        <h2 ref={results}>{films_(list.length)}{f.country && `, ${chosen ? cultureText(chosen).name : countryName(f.country)}`}</h2>
        <div className="row" role="group" aria-label={t('Sélection', 'Selección')}>
          <button aria-pressed={match === best} disabled={!best.length} onClick={() => setLevel('top')}>{t('Incontournables', 'Imprescindibles')} ({best.length})</button>
          <button aria-pressed={match === wide} onClick={() => setLevel('all')}>{t('Tous les films', 'Todas')} ({wide.length})</button>
        </div>
        {data.demo && <p className="small">{t('Sélection de départ. Les notes IMDb et les affiches arriveront bientôt.', 'Selección inicial. Las notas de IMDb y los carteles llegarán pronto.')}</p>}
        <label className="check"><input id="hide" type="checkbox" checked={hide === 'oui'} onChange={(e) => setHide(e.target.checked ? 'oui' : 'non')} />{t('Masquer les films déjà vus', 'Ocultar las que ya he visto')}{hidden > 0 && ` (${hidden})`}</label>
        {!list.length && <p>{hidden ? t('Tu as déjà tout vu ici.', 'Aquí ya lo has visto todo.') : f.country && !count.get(f.country) ? (data.searched?.[f.country] ? t('Aucun film avec une note correcte n’est répertorié pour ce pays. Essaie un pays voisin.', 'No hay ninguna película registrada con una nota correcta de este país. Prueba con un país vecino.') : t('Les films de ce pays arrivent à la prochaine mise à jour.', 'Las películas de este país llegarán con la próxima actualización.')) : t('Aucun film ne correspond.', 'Ninguna película coincide.')} {active && <button className="link" onClick={() => change({ country: '', culture: '', genre: '', decade: '', prize: '', max: 0 })}>{t('Effacer les filtres', 'Borrar los filtros')}</button>}</p>}
        <div className="grid">{list.slice(0, limit).map((x) => <Card key={x.id} film={x} seen={seen.includes(x.id)} onSeen={() => mark(x)} />)}</div>
        {last && seen.includes(last.id) && <div className="undo" role="status"><span>{filmTitle(last)} {t('est dans ton passeport.', 'está en tu pasaporte.')}</span><button className="link" onClick={() => mark(last)}>{t('Annuler', 'Deshacer')}</button></div>}
        {list.length > limit && <button className="ghost" onClick={() => setLimit(limit + PAGE)}>{t('Voir plus de films', 'Ver más películas')}</button>}
      </section>
    </>
  )
}

function FilmPage({ film, saved, toggle, rate, taste }: { film: Film; taste: Taste } & Pick<ReturnType<typeof useSaved>, 'saved' | 'toggle' | 'rate'>) {
  const es = lang === 'es' ? film.es : undefined
  const c = es ?? { title: film.title, synopsis: film.synopsis, facts: film.facts.map((x) => x.text), watch: film.watch }
  const seen = saved.seen.includes(film.id), later = saved.later.includes(film.id)
  const culture = cultureOf(film)
  const lesson = lessonsIn(lang).find((l) => l.films.includes(film.id))
  const near = taste.near(film.id, new Set(saved.seen))
  const q = encodeURIComponent(`${film.originalTitle} ${film.year ?? ''} trailer`)
  return (
    <article className="wrap film">
      <a className="back" href="#explorer">{t('Retour aux films', 'Volver a las películas')}</a>
      <div className="top">
        <Poster film={film} big />
        <div>
          <h1>{c.title}</h1>
          {film.originalTitle !== c.title && <p className="orig">{film.originalTitle}</p>}
          <p>{[countriesOf(film).map(countryName).join(' / '), film.year, film.runtime && duration(film.runtime)].filter(Boolean).join(', ')}<br />{film.genres.map(genreName).join(', ')}</p>
          <dl className="scores">
            <div><dt>IMDb</dt><dd>{film.imdb ? film.imdb.toFixed(1).replace('.', ',') : <small>{t('à venir', 'pronto')}</small>}</dd></div>
            <div><dt>Rotten Tomatoes</dt><dd>{film.rt != null ? `${film.rt} %` : <small>{t('pas de note', 'sin nota')}</small>}</dd></div>
          </dl>
        </div>
      </div>
      <div className="acts">
        <button className="main" aria-pressed={seen} onClick={() => toggle('seen', film.id)}>{seen ? t('Vu, dans ton passeport', 'Vista, en tu pasaporte') : t('Je l’ai vu', 'La he visto')}</button>
        {!seen && <button className="ghost" aria-pressed={later} onClick={() => toggle('later', film.id)}>{later ? t('Dans ta wishlist', 'En tu wishlist') : t('Ajouter à ma wishlist', 'Añadir a mi wishlist')}</button>}
      </div>
      {isDiscovery(film) && <p className="small">{t(`Découverte : seulement ${film.imdbVotes} votes sur IMDb. La note n’est pas encore fiable.`, `Descubrimiento: solo ${film.imdbVotes} votos en IMDb. La nota aún no es fiable.`)}</p>}
      <p className="syn">{c.synopsis || t('Pas encore de résumé en français.', 'Todavía no hay resumen en español.')}</p>
      <p className="small">{film.director && <>{t('Réalisation :', 'Dirección:')} {film.director}. </>}{film.cinematographer && <>{t('Image :', 'Fotografía:')} {film.cinematographer}.</>}</p>
      <div className="mynote"><b>{saved.ratings[film.id] ? t(`Ta note : ${saved.ratings[film.id]} sur 10`, `Tu nota: ${saved.ratings[film.id]} de 10`) : t('Ta note', 'Tu nota')}</b><Rate value={saved.ratings[film.id]} label={t('Ta note sur 10', 'Tu nota de 1 a 10')} onRate={(n) => rate(film.id, n)} /></div>
      <p className="links">
        <a target="_blank" rel="noopener" href={film.trailer ? `https://www.youtube.com/watch?v=${film.trailer}` : `https://www.youtube.com/results?search_query=${q}`}>{t('Bande-annonce', 'Tráiler')}</a>
        <a target="_blank" rel="noopener" href={`https://letterboxd.com/imdb/${film.imdbId}`}>Letterboxd</a>
        <a target="_blank" rel="noopener" href={`https://www.imdb.com/title/${film.imdbId}/`}>IMDb</a>
      </p>
      {!!film.awards?.length && <section>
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
      {c.facts.length > 0 && <section>
        <h2>{es ? '¿Lo sabías?' : <>Le savais-tu&nbsp;?</>}</h2>
        <ul className="facts">{c.facts.map((x, i) => <li key={x}><b>{factType(film.facts[i]?.type ?? '')}</b>{x}</li>)}</ul>
        {film.source && <p className="small">{es ? 'Fuente: ' : 'Source : '}<a target="_blank" rel="noopener" href={film.source}>{film.source.includes('wikidata') ? 'Wikidata' : es ? 'Wikipedia' : 'article Wikipédia du film'}</a></p>}
      </section>}
      {culture && <section><CultureWhy c={culture} /></section>}
      {c.watch.length > 0 && <section className="look"><h2>{es ? 'Fíjate mientras la ves' : 'À remarquer en regardant'}</h2><ul>{c.watch.map((x) => <li key={x}>{x}</li>)}</ul></section>}
      {lesson && <p><a href={`#lecon-${lesson.id}`}>{t('Leçon liée :', 'Lección relacionada:')} {lesson.title}</a></p>}
      {near.length > 0 && <section><h2>{t('Dans le même esprit', 'En la misma línea')}</h2><div className="grid">{near.map((x) => <Card key={x.id} film={x} seen={false} />)}</div></section>}
    </article>
  )
}

function LessonBlock({ l, films, seen, open }: { l: Lesson; films: Film[]; seen: string[]; open: boolean }) {
  const [pick, setPick] = useState<number | null>(null)
  return (
    <details open={open} id={l.id}>
      <summary><b>{l.title}</b><span>{l.when}</span></summary>
      <p>{l.idea}</p>
      <h3>{t('À repérer', 'En qué fijarse')}</h3>
      <ul>{l.spot.map((s) => <li key={s}>{s}</li>)}</ul>
      <div className="grid">{l.films.flatMap((id) => films.filter((f) => f.id === id)).map((f) => <Card key={f.id} film={f} seen={seen.includes(f.id)} />)}</div>
      <p className="small">{t('Pour continuer :', 'Para seguir:')} {l.more}</p>
      <div className="quiz">
        <h3>{l.quiz.q}</h3>
        {l.quiz.options.map((o, i) => <button key={o} disabled={pick !== null} className={pick === null ? '' : i === l.quiz.answer ? 'good' : i === pick ? 'bad' : ''} onClick={() => setPick(i)}>{o}</button>)}
        <p aria-live="polite">{pick !== null && `${pick === l.quiz.answer ? t('Exact.', '¡Correcto!') : t(`La réponse était « ${l.quiz.options[l.quiz.answer]} ».`, `La respuesta era «${l.quiz.options[l.quiz.answer]}».`)} ${l.quiz.why}`}</p>
      </div>
    </details>
  )
}

function Backup({ saved, restore }: Pick<ReturnType<typeof useSaved>, 'saved' | 'restore'>) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const copy = async () => {
    const code = JSON.stringify(saved)
    try { await navigator.clipboard.writeText(code); setMsg(t('Copié. Colle ce texte dans une note ou un courriel à toi-même.', 'Copiado. Pega este texto en una nota o en un correo para ti.')) }
    catch { setText(code); setMsg(t('Copie le texte ci-dessous et garde-le.', 'Copia el texto de abajo y guárdalo.')) }
  }
  return (
    <details className="backup">
      <summary><b>{t('Sauvegarder mon passeport', 'Guardar mi pasaporte')}</b><span>{t('Pour changer d’appareil ou ne rien perdre', 'Para cambiar de dispositivo o no perder nada')}</span></summary>
      <button className="main" onClick={copy}>{t('Copier ma sauvegarde', 'Copiar mi pasaporte')}</button>
      <label htmlFor="backup">{t('Restaurer une sauvegarde', 'Restaurar una copia')}</label>
      <textarea id="backup" rows={3} value={text} placeholder={t('Colle ici le texte copié', 'Pega aquí el texto copiado')} onChange={(e) => setText(e.target.value)} />
      <button className="ghost" disabled={!text.trim()} onClick={() => setMsg(restore(text) ? t('Passeport restauré.', 'Pasaporte restaurado.') : t('Ce texte n’est pas une sauvegarde CineTerra.', 'Este texto no es una copia de CineTerra.'))}>{t('Restaurer', 'Restaurar')}</button>
      <p role="status">{msg}</p>
    </details>
  )
}

function Passport({ films, saved, restore }: { films: Film[] } & Pick<ReturnType<typeof useSaved>, 'saved' | 'restore'>) {
  const get = (ids: string[]) => ids.flatMap((id) => films.filter((f) => f.id === id))
  const seen = get(saved.seen), later = get(saved.later)
  const codes = [...new Set(seen.flatMap(countriesOf))]
  return (
    <>
      <section className="hero">
        <h1>{codes.length ? plural(codes.length, t('pays visité', 'país visitado'), t('pays visités', 'países visitados')) : t('Ton passeport est vide', 'Tu pasaporte está vacío')}</h1>
        <WorldMap lit={new Set(codes)} />
        <p>{codes.length ? `${plural(seen.length, t('film vu', 'película vista'), t('films vus', 'películas vistas'))}. ${t('Pays à découvrir :', 'Países por descubrir:')} ${new Set(films.flatMap(countriesOf)).size - codes.length}.` : t('Marque un film comme vu pour recevoir ton premier tampon.', 'Marca una película como vista para recibir tu primer sello.')}</p>
      </section>
      <section className="wrap">
{codes.length > 0 && <div className="stamps">{codes.map((c) => <div key={c} className="got"><b>{countryName(c)}</b><span>{films_(seen.filter((f) => countriesOf(f).includes(c)).length)}</span>{culturesIn(c).filter((k) => seen.some((f) => cultureOf(f)?.id === k.id)).map((k) => <span key={k.id}>{cultureText(k).name}</span>)}</div>)}</div>}
        {later.length > 0 && <p><a href="#wishlist">{t('Ma wishlist :', 'Mi wishlist:')} {films_(later.length)}</a></p>}
        {seen.length > 0 && <><h2>{t('Films vus', 'Películas vistas')}</h2><div className="grid">{seen.map((f) => <Card key={f.id} film={f} seen />)}</div></>}
        <p className="small">{t('Le passeport est enregistré dans ce navigateur, sur cet appareil.', 'El pasaporte se guarda en este navegador, en este dispositivo.')}</p>
        <Backup saved={saved} restore={restore} />
      </section>
    </>
  )
}

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState(false)
  const [filters, setFilters] = useState<Filters>({ country: '', culture: '', genre: '', decade: '', prize: '', max: 0, sort: 'note' })
  const [, setLang] = useState<Lang>(lang)
  const pickLang = (l: Lang) => { saveLang(l); setLang(l) }
  document.documentElement.lang = lang
  const hash = useHash()
  const store = useSaved()
  useEffect(() => { loadFilms().then(setData, () => setError(true)) }, [])
  const taste = useMemo(() => data && new Taste(data.films), [data])
  const lessonId = hash.startsWith('lecon-') ? hash.slice(6) : ''
  useEffect(() => { if (lessonId && data) document.getElementById(lessonId)?.scrollIntoView() }, [lessonId, data])

  const film = data?.films.find((f) => `film-${f.id}` === hash)
  const tab = lessonId || hash === 'apprendre' ? 'apprendre' : hash === 'passeport' ? 'passeport' : hash === 'pour-toi' ? 'pour-toi' : hash === 'wishlist' ? 'wishlist' : 'explorer'
  return (
    <Wish.Provider value={{ ids: store.saved.later, toggle: (id) => store.toggle('later', id) }}>
      <header><a href="#explorer" className="logo">CineTerra</a>
        <nav>{[['explorer', t('Explorer', 'Explorar')], ['pour-toi', t('Pour toi', 'Para ti')], ['apprendre', t('Apprendre', 'Aprender')], ['passeport', t('Passeport', 'Pasaporte')]].map(([id, name]) => <a key={id} href={`#${id}`} aria-current={tab === id ? 'page' : undefined}>{name}</a>)}</nav>
        <a className="wishlink" href="#wishlist" aria-current={tab === 'wishlist' ? 'page' : undefined} aria-label={`${t('Ma wishlist', 'Mi wishlist')} (${store.saved.later.length})`}><Heart on={store.saved.later.length > 0} />{store.saved.later.length || ''}</a>
        <div className="lang" role="group" aria-label={t('Langue', 'Idioma')}>{([['fr', 'FR', 'Français'], ['es', 'ES', 'Español']] as const).map(([k, n, full]) => <button key={k} lang={k} aria-label={full} aria-pressed={lang === k} onClick={() => pickLang(k)}>{n}</button>)}</div>
      </header>
      <main>
        {error && <p className="wrap">{t('Les films ne se chargent pas. Recharge la page.', 'Las películas no se cargan. Recarga la página.')}</p>}
        {!data && !error && <p className="wrap">{t('Chargement des films…', 'Cargando las películas…')}</p>}
        {data && (film ? <FilmPage key={film.id} film={film} saved={store.saved} toggle={store.toggle} rate={store.rate} taste={taste!} />
          : tab === 'pour-toi' ? <ForYou max={filters.max} onMax={(max) => setFilters({ ...filters, max })} films={data.films} taste={taste!} ratings={store.saved.ratings} seen={store.saved.seen} later={store.saved.later} onRate={store.rate} card={(f, why) => <Card film={f} seen={store.saved.seen.includes(f.id)} why={why} />} />
          : tab === 'wishlist' ? <Wishlist max={filters.max} onMax={(max) => setFilters({ ...filters, max })} films={data.films} ids={store.saved.later} onRemove={(id) => store.toggle('later', id)} onSeen={(id) => store.toggle('seen', id)} card={(f) => <Card film={f} seen={false} />} />
          : tab === 'apprendre' ? <section className="wrap learn"><h1>{t('Apprends à regarder', 'Aprende a mirar')}</h1><p>{t('Six courants, ce qui les rend uniques et les films pour commencer.', 'Seis corrientes, lo que las hace únicas y las películas para empezar.')}</p>{lessonsIn(lang).map((l, i) => <LessonBlock key={l.id + lessonId} l={l} films={data.films} seen={store.saved.seen} open={lessonId ? l.id === lessonId : i === 0} />)}</section>
          : tab === 'passeport' ? <Passport films={data.films} saved={store.saved} restore={store.restore} />
          : <Explore data={data} seen={store.saved.seen} toggle={store.toggle} f={filters} set={setFilters} />)}
      </main>
      <footer className="small">{t('Ce produit utilise l’API TMDB mais n’est ni approuvé ni certifié par TMDB. Notes via OMDb et IMDb (usage non commercial). Fun facts d’après Wikipédia (CC BY-SA) et Wikidata.', 'Este producto usa la API de TMDB, pero no está avalado ni certificado por TMDB. Notas de OMDb e IMDb (uso no comercial). Curiosidades según Wikipedia (CC BY-SA) y Wikidata.')}</footer>
    </Wish.Provider>
  )
}
