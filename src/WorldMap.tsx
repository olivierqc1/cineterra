import type { MouseEvent } from 'react'
import map from './data/map.json'
import { t } from './i18n'
import { COUNTRIES, countryName, culturesIn, cultureText } from './lib'

export type Region = 'africa' | 'europe' | 'asia' | 'north' | 'south' | 'oceania'
export const REGIONS: Region[] = ['africa', 'north', 'south', 'asia', 'europe', 'oceania']
export const regionName = (r: Region) => ({
  africa: t('Afrique', 'África'), europe: t('Europe', 'Europa'), asia: t('Asie', 'Asia'),
  north: t('Amérique du Nord et centrale', 'América del Norte y Central'), south: t('Amérique du Sud', 'América del Sur'), oceania: t('Océanie', 'Oceanía'),
})[r]
export const regionOf = (code: string) => COUNTRIES.find((c) => c.code === code)?.region as Region | undefined

const points = map.points as unknown as Record<string, [number, number, number]> // x, y, taille
const spots = map.cultures as unknown as Record<string, [number, number]>
const TOUCH = 26 // taille en pixels à partir de laquelle un pays se touche facilement

type Props = { lit: Set<string>; active?: string; region?: Region | null; culture?: string; onCulture?: (id: string) => void; onPick?: (code: string) => void; onRegion?: (r: Region) => void }

export default function WorldMap({ lit, active, region, culture, onCulture, onPick, onRegion }: Props) {
  // Un pays à plusieurs cinémas s'agrandit, avec un point par cinéma.
  const local = onCulture && active ? culturesIn(active) : []
  const [cx, cy, size] = local.length ? points[active!] : [0, 0, 0]
  const [x, y, w, h] = local.length ? [cx - size * 0.7, cy - size * 0.6, size * 1.4, size * 1.2] : region ? map.regions[region] : [0, 0, map.width, map.height]

  const click = (e: MouseEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM()
    if (!onPick || !m) return
    const px = (e.clientX - m.e) / m.a, py = (e.clientY - m.f) / m.d
    const spot = local.map((c) => [c.id, Math.hypot(spots[c.id][0] - px, spots[c.id][1] - py)] as const).sort((a, b) => a[1] - b[1])[0]
    if (spot && spot[1] * m.a < 32) return onCulture?.(spot[0] === culture ? '' : spot[0])
    // Le pays touché, sinon le plus proche du doigt.
    let code = (e.target as Element).getAttribute('data-c') || ''
    if (!code || (region && points[code][2] * m.a < TOUCH)) {
      const [near, d] = Object.entries(points).map(([c, p]) => [c, Math.hypot(p[0] - px, p[1] - py)] as const).sort((a, b) => a[1] - b[1])[0]
      if (d * m.a < 30) code = near
    }
    if (!code) return
    const zone = regionOf(code)
    if (!region && zone && points[code][2] * m.a < TOUCH) onRegion?.(zone)
    else onPick(code)
  }

  const dot = w / 110
  return (
    <svg className={onPick ? 'map' : 'map still'} viewBox={`${x} ${y} ${w} ${h}`} onClick={click} role="img" aria-label={t('Carte du monde des films', 'Mapa mundial de las películas')}>
      {map.shapes.map((s, i) => <path key={i} d={s.d} data-c={s.c || undefined} className={s.c && s.c === active ? 'on' : lit.has(s.c) ? 'has' : ''}>{s.c && <title>{countryName(s.c)}</title>}</path>)}
      {map.extra.filter((c) => region || c === active).map((c) => <circle key={c} data-c={c} cx={points[c][0]} cy={points[c][1]} r={dot} className={c === active ? 'on' : lit.has(c) ? 'has' : ''} />)}
      {active && !local.length && points[active] && points[active][2] < w / 12 && <circle className="ring" cx={points[active][0]} cy={points[active][1]} r={dot * 2.6} />}
      {local.map((c) => {
        const [sx, sy] = spots[c.id], right = sx > x + w * 0.62
        return <g key={c.id} className={c.id === culture ? 'spot on' : 'spot'}><circle cx={sx} cy={sy} r={w / 60} /><text x={sx + (right ? -w / 40 : w / 40)} y={sy + w / 90} fontSize={w / 27} textAnchor={right ? 'end' : 'start'}>{cultureText(c).name.split(' (')[0]}</text></g>
      })}
    </svg>
  )
}
