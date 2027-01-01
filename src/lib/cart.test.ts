import assert from 'node:assert/strict'
import { test } from 'node:test'
import { emptyCarts, readLastOrder, replaceLine } from './cart'

test('empties every cart and keeps the rest', () => {
  const data = new Map([['cart-1', '{}'], ['cart-22', '{}'], ['last-cart', '{}'], ['delivery-details', '{}'], ['cart-fulfilment', 'x']])
  emptyCarts({ get length() { return data.size }, key: (i) => [...data.keys()][i] ?? null, removeItem: (k) => void data.delete(k) })
  assert.deepEqual([...data.keys()], ['delivery-details', 'cart-fulfilment'])
})

test('changing a line swaps it, merging with an identical one and stopping at 50', () => {
  assert.deepEqual(replaceLine({ a: 2, b: 1 }, 'a', 'c', 3), { b: 1, c: 3 })
  assert.deepEqual(replaceLine({ a: 2, b: 49 }, 'a', 'b', 3), { b: 50 })
  assert.deepEqual(replaceLine({ a: 2 }, 'a', 'a', 5), { a: 5 })
})

test('reads the last order, and drops one that is old or damaged', () => {
  const now = Date.UTC(2027, 0, 31)
  const saved = { token: '0f8fad5b-d9cb-469f-a165-70867728950e', slug: 'demo-grill', restaurant: 'Demo Grill', at: now - 86_400_000 }
  assert.deepEqual(readLastOrder(JSON.stringify(saved), now), saved)
  assert.equal(readLastOrder(JSON.stringify({ ...saved, at: now - 31 * 86_400_000 }), now), null)
  assert.equal(readLastOrder(JSON.stringify({ ...saved, slug: '../x' }), now), null)
  assert.equal(readLastOrder('not json', now), null)
  assert.equal(readLastOrder(null, now), null)
})
