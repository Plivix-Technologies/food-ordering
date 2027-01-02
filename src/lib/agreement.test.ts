import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_TEMPLATE, fillTemplate, offeredTerms, signatureState, unknownPlaceholders } from './agreement'

const terms = { commissionType: 'percent' as const, commissionValue: 1000, cardFeeShare: 50 }
const about = { agency: 'Agency Ltd', restaurant: 'Spice House', address: '1 High Street', payoutTerms: '' }

test('the default template fills completely', () => {
  const text = fillTemplate(DEFAULT_TEMPLATE, about, terms)
  assert.ok(!text.includes('{{'))
  assert.ok(text.includes('10% of the food price'))
  assert.ok(text.includes('pays 50%'))
  assert.ok(text.includes('to be agreed'))
})

test('a fixed commission reads in pounds and unknown names stay visible', () => {
  assert.equal(fillTemplate('{{commission}} {{ nope }}', about, { ...terms, commissionType: 'fixed', commissionValue: 150 }), '£1.50 from each order {{ nope }}')
  assert.deepEqual(unknownPlaceholders('{{agency}} {{nope}} {{ nope }} {{constructor}}'), ['nope', 'constructor'])
})

test('a waiting commission change is what gets signed next', () => {
  const r = { commissionType: 'percent' as const, commissionValue: 1000, pendingCommissionType: 'percent' as const, pendingCommissionValue: 1200 }
  assert.equal(offeredTerms(r, 50).commissionValue, 1200)
  assert.equal(offeredTerms({ ...r, pendingCommissionType: null, pendingCommissionValue: null }, 50).commissionValue, 1000)
})

test('signature state follows commission and card fee share', () => {
  assert.equal(signatureState(null, terms), 'unsigned')
  assert.equal(signatureState(terms, terms), 'signed')
  assert.equal(signatureState(terms, { ...terms, cardFeeShare: 60 }), 'changed')
  assert.equal(signatureState(terms, { ...terms, commissionValue: 1200 }), 'changed')
})
