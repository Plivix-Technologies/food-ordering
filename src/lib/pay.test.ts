import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { cardFeeFor, mondayOf, signedByStripe, splitPayment, statement } from './pay'

test('the agreed example: £25 food, £2.50 delivery, 10% commission, fee shared equally', () => {
  assert.equal(cardFeeFor(2750), 61)
  assert.deepEqual(splitPayment(2750, 250, 50), { cardFee: 61, restaurantFee: 31, restaurantAmount: 2469, agencyAmount: 220, applicationFee: 281 })
})

const card = { payment: 'card' as const, total: 2750, commission: 250, restaurantFee: 31, transferred: false }

test('a week with card and cash orders', () => {
  const s = statement([card, { ...card, transferred: true }, { ...card, payment: 'cash', restaurantFee: 0 }], [])
  assert.deepEqual([s.orders, s.due, s.sentByStripe, s.owed, s.net], [3, 2469, 2469, 250, 2219])
})

test('a refund taken back from the restaurant reduces what it is due in proportion', () => {
  const refund = { ...card, amount: 2750, reverse: true, delivered: true }
  assert.equal(statement([card], [refund]).due, 0)
  assert.equal(statement([card], [{ ...refund, amount: 1375 }]).due, 2469 - 1235)
  assert.equal(statement([card], [{ ...refund, reverse: false }]).due, 2469)
  assert.equal(statement([card], [{ ...refund, delivered: false }]).due, 2469)
})

test('weeks start on Monday', () => {
  assert.equal(mondayOf('2027-01-02'), '2026-12-28')
  assert.equal(mondayOf('2027-01-04'), '2027-01-04')
  assert.equal(mondayOf('2027-01-03', 1), '2027-01-04')
})

test('only a fresh, correctly signed webhook is accepted', () => {
  const now = 1_800_000_000_000
  const t = now / 1000
  const v1 = createHmac('sha256', 'whsec_x').update(`${t}.{}`).digest('hex')
  assert.equal(signedByStripe('{}', `t=${t},v1=${v1}`, 'whsec_x', now), true)
  assert.equal(signedByStripe('{ }', `t=${t},v1=${v1}`, 'whsec_x', now), false)
  assert.equal(signedByStripe('{}', `t=${t},v1=${v1}`, 'whsec_y', now), false)
  assert.equal(signedByStripe('{}', `t=${t},v1=${v1}`, 'whsec_x', now + 600_000), false)
  assert.equal(signedByStripe('{}', 'junk', 'whsec_x', now), false)
})
