import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fieldProblem } from './order'
import { waiting } from './waiting'

test('says what is wrong with one checkout field', () => {
  assert.equal(fieldProblem('name', 'A'), 'Enter your name.')
  assert.equal(fieldProblem('phone', '123'), 'Enter a phone number we can call, for example 07400 123456.')
  assert.equal(fieldProblem('address', 'x'), 'Enter the full delivery address, with house number and street.')
  assert.equal(fieldProblem('postcode', 'ZZ'), 'Enter a UK postcode, for example M1 4BT.')
  assert.equal(fieldProblem('phone', '07400 123456'), '')
  assert.equal(fieldProblem('note', ''), '')
})

test('says how long a new order has waited, and when that is too long', () => {
  const now = new Date('2027-01-01T12:00:00Z')
  const ago = (min: number) => new Date(+now - min * 60_000)
  assert.deepEqual(waiting(ago(0), now), { text: 'Just in', late: false })
  assert.deepEqual(waiting(ago(9), now), { text: 'Waiting 9 min', late: false })
  assert.deepEqual(waiting(ago(10), now), { text: 'Waiting 10 min', late: true })
  assert.deepEqual(waiting(ago(125), now), { text: 'Waiting 2 h 5 min', late: true })
})
