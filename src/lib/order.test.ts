import assert from 'node:assert/strict'
import { test } from 'node:test'
import { commissionFor, normalizePhone, normalizePostcode, priceOrder, readCustomer, readFulfilment, rulesFor } from './order'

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

test('accepts common ways of writing a UK number', () => {
  assert.equal(normalizePhone('07400 123456'), '07400123456')
  assert.equal(normalizePhone('+44 7400 123456'), '07400123456')
  assert.equal(normalizePhone('+44 (0)161 496 0000'), '01614960000')
  assert.equal(normalizePhone('0044 20 7946 0000'), '02079460000')
  assert.equal(normalizePhone('12345'), null)
  assert.equal(normalizePhone('abcdefghijk'), null)
})

test('tidies UK postcodes', () => {
  assert.equal(normalizePostcode('m14bt'), 'M1 4BT')
  assert.equal(normalizePostcode(' sw1a  1aa '), 'SW1A 1AA')
  assert.equal(normalizePostcode('54000'), null)
})

test('reads customer details and reports the first problem', () => {
  const good = { name: ' Ali ', phone: '07400123456', address: '5 Oak Street, Manchester', postcode: 'M1 4BT' }
  const ok = readCustomer(good)
  assert.ok('customer' in ok)
  assert.equal(ok.customer.name, 'Ali')
  for (const bad of [{ name: '' }, { phone: '1' }, { address: 'x' }, { postcode: 'zz' }]) assert.ok('error' in readCustomer({ ...good, ...bad }))
  assert.ok('error' in readCustomer(null))
})

test('works out commission on the food total', () => {
  assert.equal(commissionFor('percent', 1250, 2000), 250)
  assert.equal(commissionFor('fixed', 100, 1990), 100)
  assert.equal(commissionFor('percent', 0, 1990), 0)
})

test('collection needs no address, delivery fee or minimum', () => {
  const r = readCustomer({ name: 'Ali', phone: '07400123456', address: 'ignored street 12', postcode: 'M1 4BT' }, 'collection')
  assert.ok('customer' in r)
  assert.equal(r.customer.address, '')
  assert.equal(r.customer.postcode, '')
  assert.ok('error' in readCustomer({ name: 'Ali', phone: '1' }, 'collection'))
  assert.deepEqual(rulesFor(rules, 'collection'), { deliveryFee: 0, minimumOrder: 0 })
  assert.deepEqual(rulesFor(rules, 'delivery'), rules)
  assert.equal(readFulfilment('collection'), 'collection')
  assert.equal(readFulfilment('anything'), 'delivery')
})
