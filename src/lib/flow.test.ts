import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canMove, customerCanCancel, isRejectReason, isStuck } from './flow'

test('an order goes agency, restaurant, kitchen, door', () => {
  for (const [from, to] of [['new', 'confirmed'], ['confirmed', 'preparing'], ['preparing', 'ready'], ['ready', 'delivered'], ['confirmed', 'cancelled']]) assert.ok(canMove(from, to), `${from} > ${to}`)
})

test('an order cannot skip a step or come back', () => {
  for (const [from, to] of [['new', 'preparing'], ['confirmed', 'delivered'], ['preparing', 'delivered'], ['delivered', 'cancelled'], ['cancelled', 'confirmed'], ['toString', 'confirmed']]) assert.ok(!canMove(from, to), `${from} > ${to}`)
})

test('a customer can cancel only until the restaurant accepts', () => {
  assert.ok(customerCanCancel('new'))
  assert.ok(customerCanCancel('confirmed'))
  assert.ok(!customerCanCancel('preparing'))
  assert.ok(!customerCanCancel('delivered'))
})

test('an order not accepted after ten minutes is stuck', () => {
  const now = new Date('2027-01-02T12:00:00Z')
  const ago = (min: number) => new Date(+now - min * 60_000)
  assert.ok(isStuck('new', ago(10), now))
  assert.ok(isStuck('confirmed', ago(11), now))
  assert.ok(!isStuck('confirmed', ago(9), now))
  assert.ok(!isStuck('preparing', ago(60), now))
})

test('only a listed reason can be given for rejecting', () => {
  assert.ok(isRejectReason('Too busy'))
  assert.ok(!isRejectReason('because'))
})
