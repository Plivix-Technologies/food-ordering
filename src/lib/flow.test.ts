import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canMove } from './flow'

test('an order moves forward only', () => {
  assert.ok(canMove('new', 'confirmed'))
  assert.ok(canMove('new', 'cancelled'))
  assert.ok(canMove('confirmed', 'delivered'))
  assert.ok(canMove('confirmed', 'cancelled'))
  assert.ok(!canMove('new', 'delivered'))
  assert.ok(!canMove('delivered', 'cancelled'))
  assert.ok(!canMove('cancelled', 'confirmed'))
  assert.ok(!canMove('toString', 'confirmed'))
})
