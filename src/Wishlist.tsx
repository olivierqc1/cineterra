import { useState } from 'react'
import { plural, t } from './i18n'
import { countriesOf, countryName, filmTitle, type Film } from './lib'
import MaxTime, { fits } from './MaxTime'
import { solid } from './taste'

type Props = { max: number; onMax: (n: number) => void; films: Film[]; ids: string[]; onRemove: (id: string) => void; onSeen: (id: string) => void; card: (f: Film) => React.ReactNode }

export default function Wishlist({ max, onMax, films, ids, onRemove, onSeen, card }: Props) {
  const [sort, setSort] = useState('recent')
  const [msg, setMsg] = useState('')
  const [text, setText] = useState('')
  // Le dernier film ajouté en premier.
  const all = [...ids].reverse().flatMap((id) => films.filter((f) => f.id === id))
  const list = all.filter((f) => fits(f, max))
  if (sort === 'note') list.sort((a, b) => solid(b) - solid(a))
  if (sort === 'short') list.sort((a, b) => (a.runtime ?? 999) - (b.runtime ?? 999))
  if (sort === 'country') list.sort((a, b) => countryName(countriesOf(a)[0]).localeCompare(countryName(countriesOf(b)[0])))

  const copy = async () => {
    const lines = `${t('Ma wishlist CineTerra', 'Mi wishlist de CineTerra')}\n${list.map((f) => `- ${filmTitle(f)} (${f.year}, ${countryName(countriesOf(f)[0])})`).join('\n')}`
    try { await navigator.clipboard.writeText(lines); setText(''); setMsg(t('Liste copiée. Tu peux la coller dans WhatsApp.', 'Lista copiada. Puedes pegarla en WhatsApp.')) }
    catch { setText(lines); setMsg(t('Copie le texte ci-dessous.', 'Copia el texto de abajo.')) }
  }

  return (
    <section className="wrap">
      <h1>{t('Ma wishlist', 'Mi wishlist')}</h1>
      {!all.length ? <p>{t('Elle est vide. Touche le cœur sur une affiche pour ajouter un film.', 'Está vacía. Toca el corazón de un cartel para añadir una película.')} <a href="#explorer">{t('Explorer les films', 'Explorar películas')}</a></p> : <>
        <p>{plural(list.length, t('film à voir', 'película por ver'), t('films à voir', 'películas por ver'))}</p>
        <MaxTime value={max} onChange={onMax} />
        {!list.length && <p>{t('Aucun film de ta wishlist ne tient dans ce temps.', 'Ninguna película de tu wishlist cabe en ese tiempo.')}</p>}
        <div className="acts">
          <button disabled={!list.length} className="main" onClick={() => { location.hash = `film-${list[Math.floor(Math.random() * list.length)].id}` }}>{t('Choisis pour ce soir', 'Elige para esta noche')}</button>
          <button className="ghost" disabled={!list.length} onClick={copy}>{t('Copier la liste', 'Copiar la lista')}</button>
        </div>
        <p role="status" className="small">{msg}</p>
        {text && <textarea className="copytext" readOnly rows={5} value={text} aria-label={t('Liste à copier', 'Lista para copiar')} onFocus={(e) => e.target.select()} />}
        <div className="filters one"><label>{t('Trier par', 'Ordenar por')}<select id="wishsort" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="recent">{t('Ajout récent', 'Añadidas hace poco')}</option><option value="note">{t('Meilleure note', 'Mejor nota')}</option><option value="short">{t('Plus courts', 'Más cortas')}</option><option value="country">{t('Pays', 'País')}</option>
        </select></label></div>
        <div className="grid">{list.map((f) => <div key={f.id} className="cell">{card(f)}
          <button className="mark" onClick={() => onSeen(f.id)}>{t('Je l’ai vu', 'La he visto')}</button>
          <button className="link" onClick={() => onRemove(f.id)}>{t('Retirer', 'Quitar')}</button>
        </div>)}</div>
      </>}
    </section>
  )
}
