import test from 'node:test'
import assert from 'node:assert/strict'
import { parseOmdb, isSelected, wikidataFacts, wikidataIds, isStale, awardQuery, readAwardRows, pickBest, keeps } from './lib.mjs'

test('parseOmdb lit les notes et tolère N/A', () => {
  assert.deepEqual(parseOmdb({ Response: 'True', imdbRating: '8.1', imdbVotes: '12,345', Ratings: [{ Source: 'Rotten Tomatoes', Value: '97%' }] }), { imdb: 8.1, imdbVotes: 12345, rt: 97 })
  assert.deepEqual(parseOmdb({ Response: 'True', imdbRating: 'N/A', imdbVotes: 'N/A', Ratings: [] }), { imdb: null, imdbVotes: null, rt: null })
  assert.equal(parseOmdb({ Response: 'False' }), null)
})
test('isSelected applique le minimum de votes du pays', () => {
  const ir = { minImdbVotes: 1000 }
  assert.equal(isSelected({ imdb: 7.5, imdbVotes: 1200, rt: null }, ir), true)
  assert.equal(isSelected({ imdb: 6.5, imdbVotes: 1200, rt: 85 }, ir), true)
  assert.equal(isSelected({ imdb: 9, imdbVotes: 50, rt: 100 }, ir), false)
  assert.equal(isSelected({ imdb: 6.5, imdbVotes: 5000, rt: 60 }, ir), false)
})
test('wikidataFacts donne les mêmes faits en français et en espagnol', () => {
  const claim = (id, rank = 'normal') => ({ rank, mainsnak: { datavalue: { value: { id } } } })
  const claims = { P915: [claim('Q1'), claim('Q2', 'deprecated'), claim('Q3')], P166: [claim('Q4')] }
  assert.deepEqual(wikidataIds(claims), ['Q1', 'Q3', 'Q4'])
  const out = wikidataFacts(claims, { Q1: { fr: 'Séville', es: 'Sevilla' }, Q3: { fr: 'Rome', es: 'Roma' }, Q4: { fr: 'Prix' } })
  assert.deepEqual(out, { facts: [{ type: 'Tournage', text: 'Lieux de tournage : Séville, Rome.' }], es: ['Lugares de rodaje: Sevilla, Roma.'] })
  assert.deepEqual(wikidataFacts(undefined, {}), { facts: [], es: [] })
})
test('un film primé profite de seuils plus souples, sans passer d’office', () => {
  const fr = { minImdbVotes: 5000 }
  assert.equal(isSelected({ imdb: 6.6, imdbVotes: 3000, rt: null }, fr, true), true)
  assert.equal(isSelected({ imdb: 6.6, imdbVotes: 3000, rt: null }, fr), false)
  assert.equal(isSelected({ imdb: 5.9, imdbVotes: 90000, rt: 50 }, fr, true), false)
})
test('readAwardRows : gagner l’emporte sur être nommé', () => {
  const row = (imdb, won, iso, year) => ({ imdb: { value: imdb }, won: { value: String(won) }, iso: { value: iso }, ...(year && { year: { value: String(year) } }) })
  const nom = row('tt1', 0, 'FR', 2018), win = row('tt1', 1, 'IT', 2019)
  for (const rows of [[nom, win], [win, nom]]) {
    const a = readAwardRows(rows).get('tt1')
    assert.deepEqual([a.won, a.year, a.isos.sort()], [true, 2019, ['FR', 'IT']])
  }
  assert.equal(readAwardRows([row('nm5', 1, 'FR')]).size, 0)
  assert.match(awardQuery(["Palme d'Or"], ['FR', 'IR']), /"Palme d'Or"@en[\s\S]*"FR" "IR"/)
})
test('pickBest complète un pays peu représenté avec ses meilleurs films', () => {
  const film = (imdb, imdbVotes) => ({ r: { imdb, imdbVotes, rt: null } })
  const kenya = { minImdbVotes: 300 }
  const got = pickBest([film(6.4, 200), film(7.3, 900), film(5.1, 900), film(8.9, 12)], kenya)
  assert.deepEqual(got.map((x) => x.r.imdb), [7.3, 6.4])
  assert.equal(pickBest([film(6.4, 200)], kenya, 10).length, 0) // déjà assez de films
  assert.deepEqual(pickBest([film(7.2, 30), film(4, 5000)], kenya).map((x) => x.r.imdb), [7.2]) // découverte
  assert.equal(pickBest([film(7.2, 30)], kenya, 1).length, 0)
  assert.equal(pickBest(Array.from({ length: 40 }, () => film(8, 900)), kenya).length, 25)
})
test('keeps retire un film dont la note est tombée sous 6', () => {
  assert.equal(keeps({ imdb: 4.7, rt: null, watch: [] }), false)
  assert.equal(keeps({ imdb: 5.5, rt: 81, watch: [] }), true)
  assert.equal(keeps({ imdb: 6, rt: null, watch: [] }), true)
})
test('isStale', () => {
  assert.equal(isStale(null, 30), true)
  assert.equal(isStale(new Date().toISOString(), 30), false)
})
