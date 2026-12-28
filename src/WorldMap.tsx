import type { MouseEvent } from 'react'
import map from './data/map.json'
import { t } from './i18n'
import { COUNTRIES } from './lib'

const dots = map.dots as unknown as Record<string, [number, number]>

export default function WorldMap({ active, lit, onPick }: { active?: string; lit?: string[]; onPick?: (code: string) => void }) {
  const byIso = new Map(COUNTRIES.map((c) => [c.iso, c.code]))
  // Sur un téléphone les pays sont petits : un appui choisit le point le plus proche.
  const pick = (e: MouseEvent<SVGSVGElement>) => {
    if (!onPick) return
    const box = e.currentTarget.getBoundingClientRect(), s = map.width / box.width
    const x = (e.clientX - box.left) * s, y = (e.clientY - box.top) * s
    const [code, d] = Object.entries(dots).map(([c, p]) => [c, Math.hypot(p[0] - x, p[1] - y)] as const).sort((a, b) => a[1] - b[1])[0]
    if (d < 40 * s) onPick(code)
  }
  return (
    <svg className="map" viewBox={`0 0 ${map.width} ${map.height}`} onClick={pick} role="img" aria-label={t('Carte du monde des films', 'Mapa mundial de las películas')}>
      {map.shapes.map((s, i) => {
        const code = byIso.get(s.id)
        const on = code && (lit ? lit.includes(code) : true)
        return <path key={i} d={s.d} className={code && code === active ? 'on' : on ? 'has' : ''} />
      })}
      {!lit && Object.entries(dots).map(([c, [x, y]]) => <circle key={c} cx={x} cy={y} r={c === active ? 15 : 9} className={c === active ? 'on' : ''} />)}
    </svg>
  )
}
