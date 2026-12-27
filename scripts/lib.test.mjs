import test from 'node:test'
import assert from 'node:assert/strict'
import { parseOmdb, isSelected, wikidataFacts, wikidataIds, isStale } from './lib.mjs'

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
test('isStale', () => {
  assert.equal(isStale(null, 30), true)
  assert.equal(isStale(new Date().toISOString(), 30), false)
})
