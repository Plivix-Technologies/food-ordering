import assert from 'node:assert/strict'
import { test } from 'node:test'
import { milesBetween } from './area'
import { reach } from './browse'
import { locate } from './locate'

const shop = { latitude: 53.753, longitude: -2.363 }

test('measures a straight line in miles', () => {
  assert.ok(Math.abs(milesBetween(shop, { latitude: 53.753 + 1 / 69.09, longitude: -2.363 }) - 1) < 0.01)
  assert.equal(milesBetween(shop, shop), 0)
})

test('a distance range wins over listed districts, which remain the fallback', () => {
  const r = { ...shop, rangeMiles: 3, postcodes: 'M1' }
  const near = { latitude: 53.77, longitude: -2.363 }
  assert.equal(reach(r, 'BB5', near), true)
  assert.equal(reach(r, 'M1', { latitude: 53.48, longitude: -2.24 }), false)
  assert.equal(reach(r, 'M1', null), true)
  assert.equal(reach({ ...r, rangeMiles: null }, 'BB5', near), false)
  assert.equal(reach({ ...r, rangeMiles: null, postcodes: '' }, 'BB5', near), null)
})

test('looks a postcode up, and tells unknown from unreachable', async () => {
  const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch
  assert.deepEqual(await locate('bb5 0aa', answer(200, { result: shop })), shop)
  assert.equal(await locate('ZZ1 1ZZ', answer(404, {})), 'unknown')
  assert.equal(await locate('BB6 7AA', answer(500, {})), null)
  assert.equal(await locate('BB7 2AA', (async () => { throw new Error('offline') }) as typeof fetch), null)
  assert.equal(await locate('hello', answer(200, {})), 'unknown')
})
