import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cartLines, commissionFor, lineKey, normalizePhone, normalizePostcode, parseOptionLines, priceOrder, readCustomer, readFulfilment, rulesFor } from './order'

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

const pizza = { id: 4, name: 'Pizza', price: 700, available: true, options: { sizes: [{ name: 'Small', price: 700 }, { name: 'Large', price: 1100 }], extras: [{ name: 'Cheese', price: 100 }, { name: 'Olives', price: 50 }] } }

test('prices sizes and extras from the menu', () => {
  const r = priceOrder([pizza], [{ id: 4, quantity: 2, size: 'Large', extras: ['Cheese'] }, { id: 4, quantity: 1, size: 'Small' }], rules)
  assert.ok('lines' in r)
  assert.equal(r.subtotal, 3100)
  assert.equal(r.lines[0].price, 1200)
  assert.equal(r.lines[0].options, 'Large, Cheese')
})

test('refuses a missing or unknown size or extra, and the same choice twice', () => {
  const bad = [
    [{ id: 4, quantity: 1 }],
    [{ id: 4, quantity: 1, size: 'Huge' }],
    [{ id: 4, quantity: 1, size: 'Small', extras: ['Gold'] }],
    [{ id: 4, quantity: 1, size: 'Small', extras: ['Cheese', 'Cheese'] }],
    [{ id: 4, quantity: 1, size: 'Small', extras: ['Cheese', 'Olives'] }, { id: 4, quantity: 1, size: 'Small', extras: ['Olives', 'Cheese'] }],
    [{ id: 1, quantity: 1, size: 'Large' }],
  ]
  for (const lines of bad) assert.ok('error' in priceOrder([...menu, pizza], lines, rules), JSON.stringify(lines))
})

test('takes an offer off the food, not off delivery, once the food reaches its minimum', () => {
  const offer = { offerPercent: 10, offerMinimum: 2000 }
  const small = priceOrder(menu, [{ id: 1, quantity: 1 }], { ...rules, ...offer })
  assert.ok('lines' in small)
  assert.equal(small.discount, 0)
  const big = priceOrder(menu, [{ id: 1, quantity: 2 }], { ...rules, ...offer })
  assert.ok('lines' in big)
  assert.equal(big.discount, 370)
  assert.equal(big.total, 3700 - 370 + 150)
})

test('a cart key keeps the choices, and an old plain key still works', () => {
  assert.equal(lineKey(4), '4')
  assert.equal(lineKey(4, 'Large', ['Olives', 'Cheese']), lineKey(4, 'Large', ['Cheese', 'Olives']))
  const lines = cartLines({ '1': 2, [lineKey(4, 'Large', ['Cheese'])]: 1, [lineKey(4, 'Gone')]: 3, junk: 1 }, [...menu, pizza])
  assert.deepEqual(lines.map((l) => [l.item.id, l.quantity, l.price]), [[1, 2, 1850], [4, 1, 1200]])
})

test('reads option lines typed by a restaurant', () => {
  assert.deepEqual(parseOptionLines('Small 6.50\n\n Extra large £12 '), [{ name: 'Small', price: 650 }, { name: 'Extra large', price: 1200 }])
  assert.equal(parseOptionLines('Small'), null)
  assert.equal(parseOptionLines('A 1\na 2'), null)
})
