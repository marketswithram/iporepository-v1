import test from 'node:test'
import assert from 'node:assert/strict'
import { depositCsv } from '../src/utils/depositCsv.js'

test('Deposit exports separate the required target from money received', () => {
  const csv = depositCsv([
    { kind: 'REQUIRE', required_amount: 5000, balance: 0 },
    { kind: 'RECEIVE', amount: 1, required_amount: 5000, balance: 1 },
    { kind: 'REFUND', amount: 1, required_amount: 5000, balance: 0 },
    {
      kind: 'OVERRIDE',
      required_amount: 5000,
      balance: 0,
      remarks: 'Example IPO',
    },
  ])
  assert.match(csv, /"Required amount set","","5000","0"/)
  assert.match(csv, /"Payment received","1","5000","1"/)
  assert.match(csv, /"Refund processed","1","5000","0"/)
  assert.match(csv, /"Admin IPO override","","5000","0"/)
})

test('Deposit exports escape spreadsheet formulas, quotes, commas and newlines', () => {
  const csv = depositCsv([
    { kind: 'RECEIVE', reference: ' =1+1', remarks: 'Two, "notes"\nOK' },
  ])
  assert.ok(csv.includes('"\' =1+1"'))
  assert.ok(csv.includes('"Two, ""notes""\nOK"'))
})
