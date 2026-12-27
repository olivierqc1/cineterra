import test from 'node:test'
import assert from 'node:assert/strict'
import { parseOmdb, isSelected, verifiedFacts, isStale } from './lib.mjs'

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
test('verifiedFacts rejette une citation absente de l’article', () => {
  const article = 'The film was shot in thirty-eight days in Brittany. It won a prize.'
  const out = verifiedFacts([
    { type: 'Tournage', text: 'ok', quote: 'shot in thirty-eight days in Brittany' },
    { type: 'Tournage', text: 'inventé', quote: 'the director lost the only camera at sea' },
  ], article)
  assert.deepEqual(out, [{ type: 'Tournage', text: 'ok' }])
})
test('isStale', () => {
  assert.equal(isStale(null, 30), true)
  assert.equal(isStale(new Date().toISOString(), 30), false)
})
