import assert from 'node:assert/strict'
import { test } from 'node:test'
import { browse, delivers, parseDistricts, readDistrict } from './browse'

test('reads the district from a full or partial postcode', () => {
  assert.equal(readDistrict('bb5 1ab'), 'BB5')
  assert.equal(readDistrict('BB51AB'), 'BB5')
  assert.equal(readDistrict(' m1 '), 'M1')
  assert.equal(readDistrict('SW1A 1AA'), 'SW1A')
  assert.equal(readDistrict('hello'), '')
})

test('reads a list of districts as typed', () => {
  assert.deepEqual(parseDistricts('bb5, BB1  bb5 1ab;nonsense'), ['BB5', 'BB1'])
})

test('a restaurant with no list has an unknown area', () => {
  assert.equal(delivers('', 'BB5'), null)
  assert.equal(delivers('BB5, BB1', 'BB1'), true)
  assert.equal(delivers('BB5', 'BB50'), false)
})

const r = (name: string, extra: Record<string, unknown> = {}) => ({
  id: name.length, name, featured: false, postcodes: '', collection: false, offerPercent: 0, deliveryFee: 200,
  deliveryMinutes: 30 as number | null, rating: null as { average: string; count: number } | null,
  availability: 'open' as const, opensAt: '00:00', closesAt: '00:00', cuisines: [] as { slug: string }[], dishNames: [] as string[], ...extra,
})
const names = (x: { name: string }[]) => x.map((y) => y.name)

test('searches restaurant and dish names', () => {
  const list = [r('Spice Hut', { dishNames: ['Lamb biryani'] }), r('Burger Yard', { id: 2 })]
  assert.deepEqual(browse(list, { q: 'biryani' }).map((x) => x.matched), [['Lamb biryani']])
  assert.deepEqual(names(browse(list, { q: 'burger' })), ['Burger Yard'])
})

test('postcode keeps those that deliver or allow collection, unknown areas last', () => {
  const list = [
    r('Unknown', { featured: true }),
    r('Near', { postcodes: 'BB5' }),
    r('Far', { postcodes: 'M1' }),
    r('Pickup', { postcodes: 'M1', collection: true }),
  ]
  const found = browse(list, { postcode: 'BB5 1AB' })
  assert.deepEqual(found.map((x) => [x.name, x.area]), [['Near', 'delivers'], ['Unknown', 'unknown'], ['Pickup', 'collect']])
})

test('filters offers, free delivery, rating and collection', () => {
  const list = [r('A', { offerPercent: 10 }), r('Bb', { deliveryFee: 0 }), r('Ccc', { rating: { average: '4.5', count: 3 } }), r('Dddd', { collection: true })]
  assert.deepEqual(names(browse(list, { offers: '1' })), ['A'])
  assert.deepEqual(names(browse(list, { free: '1' })), ['Bb'])
  assert.deepEqual(names(browse(list, { top: '1' })), ['Ccc'])
  assert.deepEqual(names(browse(list, { collect: '1' })), ['Dddd'])
})

test('sorts by rating, time and fee, with missing values last', () => {
  const list = [
    r('A', { deliveryMinutes: null, deliveryFee: 300 }),
    r('Bb', { deliveryMinutes: 20, deliveryFee: 100, rating: { average: '3.0', count: 1 } }),
    r('Ccc', { deliveryMinutes: 45, deliveryFee: 0, rating: { average: '4.8', count: 2 } }),
  ]
  assert.deepEqual(names(browse(list, { sort: 'rating' })), ['Ccc', 'Bb', 'A'])
  assert.deepEqual(names(browse(list, { sort: 'time' })), ['Bb', 'Ccc', 'A'])
  assert.deepEqual(names(browse(list, { sort: 'fee' })), ['Ccc', 'Bb', 'A'])
})
