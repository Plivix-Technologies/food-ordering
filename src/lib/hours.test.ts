import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isOpen } from './hours'

const at = (pakistanTime: string) => new Date(`2026-06-15T${pakistanTime}:00+05:00`)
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
