import assert from 'node:assert/strict'
import { test } from 'node:test'
import { commissionFor, normalizePhone, priceOrder, readCustomer } from './order'

const menu = [
  { id: 1, name: 'Karahi', price: 1850, available: true },
  { id: 2, name: 'Naan', price: 70, available: true },
  { id: 3, name: 'Tikka', price: 360, available: false },
]
const rules = { deliveryFee: 150, minimumOrder: 1000 }

test('prices an order from the menu, not from the customer', () => {
  const r = priceOrder(menu, [{ id: 1, quantity: 1 }, { id: 2, quantity: 2 }], rules)
  assert.ok('lines' in r)
  assert.equal(r.subtotal, 1990)
  assert.equal(r.total, 2140)
})

test('refuses sold out, unknown, repeated and silly lines', () => {
  for (const lines of [[{ id: 3, quantity: 3 }], [{ id: 9, quantity: 1 }], [{ id: 1, quantity: -1 }], [{ id: 1, quantity: 1.5 }], [{ id: 1, quantity: 51 }], [{ id: 1, quantity: 1 }, { id: 1, quantity: 1 }], [], 'x', [null]]) {
    assert.ok('error' in priceOrder(menu, lines, rules), JSON.stringify(lines))
  }
})

test('enforces the minimum order on food only', () => {
  assert.ok('error' in priceOrder(menu, [{ id: 2, quantity: 13 }], rules))
  assert.ok('lines' in priceOrder(menu, [{ id: 2, quantity: 15 }], rules))
})

test('accepts common ways of writing a Pakistani number', () => {
  assert.equal(normalizePhone('0300-1234567'), '03001234567')
  assert.equal(normalizePhone('+92 300 1234567'), '03001234567')
  assert.equal(normalizePhone('0092 300 1234567'), '03001234567')
  assert.equal(normalizePhone('042 35761234'), '04235761234')
  assert.equal(normalizePhone('12345'), null)
  assert.equal(normalizePhone('abcdefghijk'), null)
})

test('reads customer details and reports the first problem', () => {
  const ok = readCustomer({ name: ' Ali ', phone: '03001234567', address: 'House 5, Street 2, Gulberg' })
  assert.ok('customer' in ok)
  assert.equal(ok.customer.name, 'Ali')
  assert.ok('error' in readCustomer({ name: '', phone: '03001234567', address: 'House 5, Street 2' }))
  assert.ok('error' in readCustomer({ name: 'Ali', phone: '1', address: 'House 5, Street 2' }))
  assert.ok('error' in readCustomer({ name: 'Ali', phone: '03001234567', address: 'x' }))
  assert.ok('error' in readCustomer(null))
})

test('works out commission on the food total', () => {
  assert.equal(commissionFor('percent', 10, 1990), 199)
  assert.equal(commissionFor('fixed', 100, 1990), 100)
  assert.equal(commissionFor('percent', null, 1990), 0)
})
