import assert from 'node:assert/strict'
import { test } from 'node:test'
import { matches, paginate, toCsv } from './table'

const rows = Array.from({ length: 31 }, (_, i) => i + 1)

test('cuts a list into pages and keeps the page number in range', () => {
  assert.deepEqual(paginate(rows, 1, 15), { rows: rows.slice(0, 15), page: 1, pages: 3, total: 31 })
  assert.deepEqual(paginate(rows, 3, 15).rows, [31])
  assert.equal(paginate(rows, 99, 15).page, 3)
  assert.equal(paginate(rows, 0, 15).page, 1)
  assert.deepEqual(paginate([], 2, 15), { rows: [], page: 1, pages: 1, total: 0 })
})

test('searches any of the given values, ignoring case and spaces around', () => {
  assert.equal(matches(' GRILL ', 'Demo Grill', 'x'), true)
  assert.equal(matches('', 'anything'), true)
  assert.equal(matches('zz', 'Demo', null, undefined, 4), false)
})

test('writes CSV that a spreadsheet cannot run as a formula', () => {
  assert.equal(toCsv(['Name', 'Note'], [['A, B', 'say "hi"\nbye']]), '\uFEFFName,Note\r\n"A, B","say ""hi""\nbye"\r\n')
  assert.equal(toCsv(['x'], [['=1+1'], ['+44'], ['@a'], ['-2'], [-2]]), "\uFEFFx\r\n'=1+1\r\n'+44\r\n'@a\r\n'-2\r\n-2\r\n")
})
