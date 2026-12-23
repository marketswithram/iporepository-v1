import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  formatNseIssueUrl,
  mergeSubscriptionData,
  parseNseIssueUrl,
  parseNseSubscription,
} from '../src/utils/nseSubscription.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const sdeSample = JSON.parse(
  fs.readFileSync(path.join(here, 'fixtures', 'nse_sde_sample.json'), 'utf-8'),
)

test('parseNseIssueUrl extracts symbol and series from URL or bare symbol', () => {
  assert.deepEqual(
    parseNseIssueUrl(
      'https://www.nseindia.in/market-data/issue-information?symbol=SDE&series=EQ&type=Active',
    ),
    { symbol: 'SDE', series: 'EQ' },
  )
  assert.deepEqual(
    parseNseIssueUrl(
      'https://www.nseindia.com/market-data/issue-information?symbol=carlindia&series=sm',
    ),
    { symbol: 'CARLINDIA', series: 'SM' },
  )
  assert.deepEqual(parseNseIssueUrl('sde'), { symbol: 'SDE', series: 'EQ' })
  assert.equal(parseNseIssueUrl(''), null)
  assert.equal(
    parseNseIssueUrl('https://www.nseindia.in/market-data/issue-information'),
    null,
  )
  assert.equal(parseNseIssueUrl('invalid symbol!'), null)
})

test('formatNseIssueUrl builds canonical issue-information URL', () => {
  assert.equal(
    formatNseIssueUrl('SDE', 'EQ'),
    'https://www.nseindia.in/market-data/issue-information?symbol=SDE&series=EQ&type=Active',
  )
  assert.equal(formatNseIssueUrl(''), '')
})

test('parseNseSubscription reads activeCat.dataList (combined NSE + BSE) including Employees', () => {
  const parsed = parseNseSubscription(sdeSample)
  assert.deepEqual(parsed, {
    qib: 0,
    nii: 0.29,
    retail: 0.94,
    employees: 2.16,
    total: 0.25,
    as_of: '23-Dec-2026 17:00:00',
  })
})

test('parseNseSubscription sets employees to null when IPO has no employee category', () => {
  const payload = {
    activeCat: {
      dataList: [
        { category: 'Qualified Institutional Buyers(QIBs)', noOfTotalMeant: '1.50', srNo: '1' },
        { category: 'Non Institutional Investors', noOfTotalMeant: '2.25', srNo: '2' },
        { category: 'Retail Individual Investors(RIIs)', noOfTotalMeant: '3.10', srNo: '3' },
        { category: 'Total', noOfTotalMeant: '2.15', srNo: null },
      ],
      updateTime: 'Updated as on 24-Dec-2026 12:00:00',
    },
  }
  assert.deepEqual(parseNseSubscription(payload), {
    qib: 1.5,
    nii: 2.25,
    retail: 3.1,
    employees: null,
    total: 2.15,
    as_of: '24-Dec-2026 12:00:00',
  })
})

test('parseNseSubscription falls back to bidDetails when activeCat is empty and returns null on empty payload', () => {
  const fallback = parseNseSubscription({ bidDetails: sdeSample.bidDetails })
  assert.deepEqual(fallback, {
    qib: 0,
    nii: 0.19,
    retail: 0.55,
    employees: 1.06,
    total: 0.15,
    as_of: null,
  })
  assert.equal(parseNseSubscription({}), null)
  assert.equal(parseNseSubscription(null), null)
})

test('mergeSubscriptionData preserves period_label and tracker_status while updating figures', () => {
  const existing = {
    total: 0.1,
    qib: 0,
    nii: 0.05,
    retail: 0.2,
    period_label: 'Day 2 - Live',
    tracker_status: 'Live',
  }
  const merged = mergeSubscriptionData(existing, parseNseSubscription(sdeSample))
  assert.deepEqual(merged, {
    total: 0.25,
    qib: 0,
    nii: 0.29,
    retail: 0.94,
    employees: 2.16,
    as_of: '23-Dec-2026 17:00:00',
    period_label: 'Day 2 - Live',
    tracker_status: 'Live',
  })
})
