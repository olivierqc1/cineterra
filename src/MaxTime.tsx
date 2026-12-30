import { t } from './i18n'
import type { Film } from './lib'

const LIMITS = [75, 90, 105, 120, 150]
export const duration = (min: number) => min < 60 ? `${min}\u00a0min` : `${Math.floor(min / 60)}\u00a0h${min % 60 ? `\u00a0${String(min % 60).padStart(2, '0')}` : ''}`
// 0 = pas de limite. Un film sans durée connue est écarté dès qu'il y a une limite.
export const fits = (f: Film, max: number) => !max || (f.runtime != null && f.runtime <= max)

export default function MaxTime({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="time">
      <b id="time">{t('J’ai combien de temps ?', '¿Cuánto tiempo tengo?')}</b>
      <div className="row" role="group" aria-labelledby="time">
        <button aria-pressed={!value} onClick={() => onChange(0)}>{t('Peu importe', 'Da igual')}</button>
        {LIMITS.map((n) => <button key={n} aria-pressed={value === n} onClick={() => onChange(value === n ? 0 : n)}>{duration(n)}</button>)}
      </div>
    </div>
  )
}
