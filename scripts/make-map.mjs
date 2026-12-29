// Fabrique src/data/map.json et config/countries.json. À relancer seulement pour changer la carte :
//   npm i --no-save d3-geo topojson-client world-atlas world-countries && node scripts/make-map.mjs
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const world = require('world-atlas/countries-110m.json')
const info = require('world-countries')

// Trop petits pour cette carte, mais avec un vrai cinéma : affichés par un point.
const EXTRA = ['HK', 'SG', 'MT', 'MU', 'CV', 'BH', 'AD', 'AG', 'BB', 'KM', 'DM', 'FM', 'GD', 'KI', 'KN', 'LC', 'LI', 'MC', 'MV', 'MH', 'NR', 'PW', 'SM', 'ST', 'SC', 'TO', 'TV', 'VA', 'VC', 'WS']
// À l'est de la ligne de changement de date : dessinés près des Fidji plutôt qu'à l'autre bout de la carte.
const MOVED = { TO: [179.5, -21], WS: [179.5, -13.6] }
const { cultures } = JSON.parse(readFileSync(new URL('../config/cultures.json', import.meta.url)))
// Pas de cinéma propre, ou rattachés à un autre pays.
const SKIP = ['AQ', 'TF', 'FK', 'GL', 'NC', 'EH']
const NAMES = { HK: ['Hong Kong', 'Hong Kong'], PS: ['Palestine', 'Palestina'], CD: ['RD Congo', 'RD del Congo'], CG: ['Congo', 'Congo'], MM: ['Birmanie', 'Birmania'] }
// Seuils : [votes IMDb, votes TMDB, pages TMDB]. Par défaut, un petit pays reste facile à remplir.
const SMALL = [300, 3, 2]
const LIMITS = {
  FR: [5000, 300, 4], IT: [4000, 250, 4], ES: [3000, 200, 4], JP: [5000, 300, 4], KR: [4000, 200, 4], IR: [1000, 40, 4], MX: [1500, 80, 4], BR: [1500, 80, 4], IN: [3000, 80, 4], DK: [1500, 80, 4],
  US: [50000, 3000, 3], GB: [20000, 800, 3], DE: [5000, 200, 3], CA: [5000, 150, 3], AU: [5000, 150, 3], CN: [3000, 80, 3], HK: [3000, 80, 3], SE: [2000, 60, 3], RU: [3000, 60, 3], PL: [2000, 40, 3], TR: [3000, 40, 3], AR: [2000, 40, 3], BE: [2000, 60, 3], NL: [2000, 60, 3], NO: [2000, 50, 3], IE: [3000, 80, 3],
}
const BOXES = { africa: [-27, 59, -36, 38], europe: [-24, 45, 33.5, 71], asia: [27, 146, -11, 54], north: [-128, -58, 7, 62], south: [-83, -33, -56, 13], oceania: [112, 180, -48, 1] }
const regionOf = (c) => c.region === 'Americas' ? (c.subregion === 'South America' ? 'south' : 'north') : c.region.toLowerCase()

const shapes = feature(world, world.objects.countries).features.filter((f) => f.id !== '010')
const all = { type: 'FeatureCollection', features: shapes }
const proj = geoNaturalEarth1().fitWidth(1000, all)
const path = geoPath(proj).digits(1)
const byNum = new Map(info.map((c) => [c.ccn3, c])), by2 = new Map(info.map((c) => [c.cca2, c]))
const codeOf = (f) => byNum.get(f.id)?.cca2 ?? (f.properties.name === 'Kosovo' ? 'XK' : '')
const r1 = (n) => Math.round(n * 10) / 10

const out = [], points = {}
for (const f of shapes) {
  const code = codeOf(f)
  out.push({ c: SKIP.includes(code) ? '' : code, d: path(f) })
  if (!code || SKIP.includes(code)) continue
  // Le plus grand morceau du pays : évite que la Guyane déplace la France.
  const parts = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates })) : [f.geometry]
  const main = parts.sort((a, b) => path.area(b) - path.area(a))[0]
  const [[x0, y0], [x1, y1]] = path.bounds(main), [x, y] = path.centroid(main)
  points[code] = [r1(x), r1(y), r1(Math.max(x1 - x0, y1 - y0))]
}
for (const code of EXTRA) { const [lat, lng] = by2.get(code).latlng, [x, y] = proj(MOVED[code] ?? [lng, lat]); points[code] = [r1(x), r1(y), 0] }

const regions = {}
for (const [name, [w, e, s, n]] of Object.entries(BOXES)) {
  const pts = []
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) pts.push(proj([w + (e - w) * i / 10, s + (n - s) * j / 10]))
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys)
  regions[name] = [r1(x), r1(y), r1(Math.max(...xs) - x), r1(Math.max(...ys) - y)]
}
const height = Math.ceil(path.bounds(all)[1][1])
writeFileSync(new URL('../src/data/map.json', import.meta.url), JSON.stringify({ width: 1000, height, regions, extra: EXTRA, points, cultures: Object.fromEntries(cultures.map((c) => [c.id, proj(c.at).map(r1)])), shapes: out }))

const fr = new Intl.DisplayNames('fr', { type: 'region' }), es = new Intl.DisplayNames('es', { type: 'region' })
const list = Object.keys(points).map((code) => {
  const [minImdbVotes, minTmdbVotes, pages] = LIMITS[code] ?? SMALL
  return { code, name: NAMES[code]?.[0] ?? fr.of(code), es: NAMES[code]?.[1] ?? es.of(code), region: regionOf(by2.get(code)), minImdbVotes, minTmdbVotes, pages }
}).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
writeFileSync(new URL('../config/countries.json', import.meta.url), '[\n' + list.map((c) => '  ' + JSON.stringify(c)).join(',\n') + '\n]\n')
console.log(list.length, 'pays', regions)
