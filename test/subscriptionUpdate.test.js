import assert from 'node:assert/strict'
import test from 'node:test'
import { mapRawIpoToCanonical } from '../src/utils/ipoFieldMapper.js'
import {
  subscriptionChanges,
  updatedSubscription,
} from '../src/utils/subscriptionUpdate.js'

const latest = new Date('2026-12-24T13:45:00.000Z')
const sourceTime = '24-Dec-2026 19:00:00'
const imported = (subscription) =>
  mapRawIpoToCanonical({ subscription }).details.subscription

test('manual edits date changed figures and preserve the latest unedited categories', () => {
  const original = {
    total: '1.20',
    retail: 0,
    employees: 0.3,
    as_of: sourceTime,
  }
  const draft = { total: 1.2, retail: null, employees: 0.3 }
  const changes = subscriptionChanges(original, draft)
  assert.deepEqual(changes, { retail: null })
  const afterSync = { ...original, total: 1.5, employees: 0.4 }
  assert.deepEqual(updatedSubscription(afterSync, changes, latest), {
    ...afterSync,
    retail: null,
    as_of: latest.toISOString(),
  })
})

test('saving equivalent values, missing categories or an unrelated edit omits the subscription write', () => {
  const existing = { total: 0, as_of: sourceTime, period_label: 'Day 1' }
  const changes = subscriptionChanges(existing, {
    total: '0.00',
    employees: null,
    period_label: 'Day 1',
  })
  assert.equal(updatedSubscription(existing, changes, latest), undefined)
  assert.equal(
    updatedSubscription(
      {},
      subscriptionChanges({}, imported({}), true),
      latest,
    ),
    undefined,
  )
  assert.equal(
    updatedSubscription(existing, { disclaimer: 'Revised wording' }, latest)
      .as_of,
    sourceTime,
  )
  assert.equal(
    updatedSubscription({}, { disclaimer: 'Awaiting publication' }, latest)
      .as_of,
    undefined,
  )
})

test('JSON creation uses an explicit observation time or stamps the first published snapshot', () => {
  const data = imported({
    total_subscription_times: 0,
    as_of: sourceTime,
    employees: 0.04,
  })
  assert.equal(data.period_label, null)
  assert.deepEqual(
    updatedSubscription({}, subscriptionChanges({}, data, true), latest),
    {
      total: 0,
      employees: 0.04,
      as_of: sourceTime,
    },
  )
  const legacy = imported({ total: 1.4, as_of: 'Day 2 - Live' })
  assert.equal(legacy.as_of, null)
  assert.deepEqual(
    updatedSubscription({}, subscriptionChanges({}, legacy, true), latest),
    {
      total: 1.4,
      period_label: 'Day 2 - Live',
      as_of: latest.toISOString(),
    },
  )
})

test('re-importing an unchanged original snapshot leaves newer live figures intact', () => {
  const original = imported({ total: 0.8, retail: 0.53, as_of: sourceTime })
  const latestQuote = {
    total: 1.3,
    retail: 0.9,
    employees: 0,
    as_of: latest.toISOString(),
  }
  assert.equal(
    updatedSubscription(
      latestQuote,
      subscriptionChanges(original, original, true),
    ),
    undefined,
  )

  const newTime = '24-Dec-2026 19:30:00'
  const revised = imported({ total: 2.4, updated_at: newTime })
  const changes = subscriptionChanges(original, revised, true)
  assert.deepEqual(updatedSubscription(latestQuote, changes), {
    ...latestQuote,
    total: 2.4,
    as_of: newTime,
  }) // Publishing the same numeric reading for a new observation time is meaningful.
  const repeated = imported({ total: 0.8, as_of: newTime })
  assert.deepEqual(
    updatedSubscription(
      latestQuote,
      subscriptionChanges(original, repeated, true),
    ),
    {
      ...latestQuote,
      total: 0.8,
      as_of: newTime,
    },
  )
})
