import test from 'node:test'
import assert from 'node:assert/strict'
import { todayIso } from '../src/utils/ipoCalendar.js'
import {
  currentFinancialYear,
  periodBounds,
  periodLabel,
  readPeriod,
  savePeriod,
  REPORT_PERIOD_KEY,
  ADMIN_PERIOD_KEY,
} from '../src/utils/reportPeriod.js'

test('the default financial year changes at midnight on April 1 in India', () => {
  const before = todayIso(new Date('2026-03-31T18:29:59Z'))
  const after = todayIso(new Date('2026-03-31T18:30:00Z'))
  assert.equal(currentFinancialYear(before), 2025)
  assert.equal(currentFinancialYear(after), 2026)
  assert.equal(currentFinancialYear('2027-01-01'), 2026)
})

test('financial and calendar years have exclusive upper bounds', () => {
  assert.equal(periodLabel('FY2026'), 'FY 2026–27')
  assert.deepEqual(periodBounds('FY2026'), {
    from: '2026-04-01',
    until: '2027-04-01',
  })
  assert.equal(periodLabel('CY2024'), '2024')
  assert.deepEqual(periodBounds('CY2024'), {
    from: '2024-01-01',
    until: '2025-01-01',
  })
  assert.deepEqual(periodBounds('ALL'), { from: null, until: null })
})

test('selection survives navigation only for the same member and clears on logout', (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  const data = new Map()
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      setItem: (key, value) => data.set(key, value),
      getItem: (key) => data.get(key) ?? null,
      removeItem: (key) => data.delete(key),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else delete globalThis.sessionStorage
  })
  for (const period of ['FY2025', 'CY2026', 'ALL']) {
    savePeriod('member', period)
    assert.equal(readPeriod('member'), period)
    assert.equal(readPeriod('other'), null)
  }
  savePeriod('member', 'FY2024', ADMIN_PERIOD_KEY)
  assert.equal(readPeriod('member', ADMIN_PERIOD_KEY), 'FY2024')
  assert.equal(readPeriod('other', ADMIN_PERIOD_KEY), null)
  assert.equal(readPeriod('member'), 'ALL')
  savePeriod(null, null)
  savePeriod(null, null, ADMIN_PERIOD_KEY)
  assert.equal(readPeriod('member', ADMIN_PERIOD_KEY), null)
  assert.equal(readPeriod('member'), null)
  data.set(REPORT_PERIOD_KEY, '{')
  assert.equal(readPeriod('member'), null)
})
