import assert from 'node:assert/strict'
import { test } from 'node:test'
import { emptyCarts } from './cart'

test('empties every cart and keeps the rest', () => {
  const data = new Map([['cart-1', '{}'], ['cart-22', '{}'], ['last-cart', '{}'], ['delivery-details', '{}'], ['cart-fulfilment', 'x']])
  emptyCarts({ get length() { return data.size }, key: (i) => [...data.keys()][i] ?? null, removeItem: (k) => void data.delete(k) })
  assert.deepEqual([...data.keys()], ['delivery-details', 'cart-fulfilment'])
})
