import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gbp, parsePounds, poundsInput } from './money'

test('reads typed prices as pence', () => {
  assert.equal(parsePounds('4'), 400)
  assert.equal(parsePounds('4.5'), 450)
  assert.equal(parsePounds(' £4.50 '), 450)
  assert.equal(parsePounds('0.07'), 7)
  for (const bad of ['-1', 'abc', '', '4.505', '4,50', '1e3', null]) assert.equal(parsePounds(bad), null, String(bad))
})

test('writes pence as pounds', () => {
  assert.equal(gbp(123450), '£1,234.50')
  assert.equal(poundsInput(450), '4.50')
})
