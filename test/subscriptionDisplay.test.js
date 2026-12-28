import test from 'node:test'
import assert from 'node:assert/strict'
import {
  subscriptionDisplay,
  subscriptionFillPercent,
  subscriptionTimestampMs,
} from '../src/utils/subscriptionDisplay.js'

test('subscription bars fill against 1x for each category', () => {
  for (const [value, percent] of [
    [0, 0],
    [0.52, 52],
    [1, 100],
    [2.75, 100],
    ['0.52', 52],
    ['0.52x', 52],
    ['0.52×', 52],
    [null, 0],
    ['', 0],
    ['unknown', 0],
  ]) {
    assert.equal(subscriptionFillPercent(value), percent, String(value))
  }
})

const model = {
  start_date: '2026-12-24',
  end_date: '2026-12-28',
  d: { subscription_synced_at: '2026-12-26T10:30:00Z' },
  sub: {
    period_label: 'Day 1 - Live',
    tracker_status: 'Live Tracker',
    as_of: '24-Dec-2026 19:00:00',
  },
}
const close = Date.parse('2026-12-28T11:30:00Z')

test('closing at 17:00 IST shows only the snapshot date and changes the period, tracker and disclaimer', () => {
  const live = subscriptionDisplay(model, close - 1)
  assert.equal(live.periodLabel, 'Day 1 - Live')
  assert.equal(live.trackerLabel, 'Live Tracker')
  assert.match(live.disclaimer, /may change/)
  assert.equal(live.updatedLabel, '24 Dec 2026, 19:00:00 IST')
  for (const now of [close, close + 86400000]) {
    const final = subscriptionDisplay(model, now)
    assert.equal(final.periodLabel, 'Final subscription')
    assert.equal(final.trackerLabel, 'Final')
    assert.match(final.disclaimer, /Bidding has closed/)
    assert.equal(final.updatedLabel, '24 Dec 2026')
  }
})

test('ISO offsets and NSE wall-clock timestamps are independent of the browser timezone', () => {
  const instant = Date.parse('2026-12-24T13:30:00.000Z')
  for (const value of [
    '24-Dec-2026 19:00:00',
    '24-Dec-2026 19:00:00 IST',
    'Updated as on 24-Dec-2026 19:00:00',
    '2026-12-24T13:30:00.000Z',
    '2026-12-24T14:30:00+0100',
    '2026-12-24 19:00:00',
  ])
    assert.equal(subscriptionTimestampMs(value), instant, value)
  for (const value of [
    null,
    '',
    'Recent',
    '2026-12-24',
    '31-Feb-2026 17:00:00',
  ]) {
    assert.equal(subscriptionTimestampMs(value), null)
  }
})

test('fresh figures cannot inherit a contradictory imported live day number', () => {
  const snapshot = {
    ...model,
    sub: { ...model.sub, as_of: '2026-12-25T20:30:00Z' },
  }
  const display = subscriptionDisplay(snapshot, close - 1)
  assert.equal(display.periodLabel, 'Live subscription')
  assert.equal(display.updatedLabel, '26 Dec 2026, 02:00:00 IST')
  assert.equal(subscriptionDisplay(snapshot, close).updatedLabel, '26 Dec 2026')
})

test('imported final status is honored even without a close date; an anticipated final update stays live', () => {
  for (const sub of [
    { period_label: 'Day 3 (Final)' },
    { tracker_status: 'Closed' },
  ]) {
    assert.equal(subscriptionDisplay({ sub }, close).trackerLabel, 'Final')
  }
  const display = subscriptionDisplay(
    { sub: { tracker_status: 'Awaiting final figures' } },
    close,
  )
  assert.equal(display.trackerLabel, 'Awaiting final figures')
})

test('missing source timestamps can use the sync time and never use an unrelated edit or the current clock', () => {
  assert.equal(
    subscriptionDisplay({ ...model, sub: {} }, close - 1).updatedLabel,
    '26 Dec 2026, 16:00:00 IST',
  )
  assert.equal(
    subscriptionDisplay({ ...model, sub: {} }, close).updatedLabel,
    '26 Dec 2026',
  )
  assert.equal(
    subscriptionDisplay(
      { sub: {}, d: { updated_at: '2026-12-28T10:00Z' } },
      close,
    ).updatedLabel,
    '',
  )
})

test('a closed issue with no schedule can display a legacy timestamp stored in the period label', () => {
  const historical = {
    status: 'CLOSED',
    sub: { period_label: '24-Dec-2026 19:00:00' },
  }
  const display = subscriptionDisplay(historical, close)
  assert.equal(display.trackerLabel, 'Final')
  assert.equal(display.updatedLabel, '24 Dec 2026')
})

test('a final subscription preserves the day when the source supplies only a date', () => {
  const historical = { status: 'COMPLETED', sub: { as_of: '2026-12-24' } }
  assert.equal(
    subscriptionDisplay(historical, close).updatedLabel,
    '24 Dec 2026',
  )
})

test('the time appears when the bidding start date arrives in India', () => {
  const opening = Date.parse('2026-12-24T00:00:00+05:30')
  const snapshot = { ...model, sub: { as_of: '2026-12-23T10:00:00Z' } }
  assert.equal(
    subscriptionDisplay(snapshot, opening - 1).updatedLabel,
    '23 Dec 2026',
  )
  assert.equal(
    subscriptionDisplay(snapshot, opening).updatedLabel,
    '23 Dec 2026, 15:30:00 IST',
  )
})
