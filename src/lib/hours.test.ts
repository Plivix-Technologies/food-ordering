import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isOpen, timeSlots } from './hours'

const at = (ukSummerTime: string) => new Date(`2026-06-15T${ukSummerTime}:00+01:00`)
const day = { availability: 'auto' as const, opensAt: '12:00', closesAt: '23:00' }
const night = { availability: 'auto' as const, opensAt: '18:00', closesAt: '02:00' }

test('daytime hours', () => {
  assert.equal(isOpen(day, at('11:59')), false)
  assert.equal(isOpen(day, at('12:00')), true)
  assert.equal(isOpen(day, at('23:00')), false)
})

test('hours past midnight', () => {
  assert.equal(isOpen(night, at('01:30')), true)
  assert.equal(isOpen(night, at('02:00')), false)
  assert.equal(isOpen(night, at('19:00')), true)
})

test('manual switch wins', () => {
  assert.equal(isOpen({ ...day, availability: 'closed' }, at('13:00')), false)
  assert.equal(isOpen({ ...day, availability: 'open' }, at('03:00')), true)
})

test('offers later times only while the restaurant stays open', () => {
  const r = { availability: 'auto' as const, opensAt: '11:00', closesAt: '14:00' }
  // 12:05 in London in January
  assert.deepEqual(timeSlots(r, new Date('2027-01-05T12:05:00Z')), ['12:45', '13:00', '13:15', '13:30', '13:45'])
  assert.deepEqual(timeSlots({ ...r, availability: 'closed' }, new Date('2027-01-05T12:05:00Z')), [])
})

test('a paused restaurant takes no orders until the pause ends', () => {
  const now = new Date('2027-01-02T12:00:00Z')
  const r = { availability: 'open' as const, pausedUntil: new Date('2027-01-02T12:30:00Z') }
  assert.equal(isOpen(r, now), false)
  assert.equal(isOpen(r, new Date('2027-01-02T12:31:00Z')), true)
})
