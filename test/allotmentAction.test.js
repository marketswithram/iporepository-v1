import test from 'node:test'
import assert from 'node:assert/strict'
import { allotmentAction, nowIst } from '../src/utils/ipoPhase.js'

const ipo = {
  status: 'OPEN',
  details: {
    allotment_date: '2026-12-18',
    registrar: { name: 'MUFG Intime India Private Limited' },
  },
}
const before = nowIst(new Date('2026-12-18T14:29:59Z'))
const cutoff = nowIst(new Date('2026-12-18T14:30:00Z'))

test('Only Allotment & Listing switches from Apply at 20:00 IST', () => {
  assert.equal(allotmentAction(ipo, 'allotment', before), null)
  const action = allotmentAction(ipo, 'allotment', cutoff)
  assert.equal(
    action.url,
    'https://in.mpms.mufg.com/Initial_Offer/public-issues.html',
  )
  assert.deepEqual(
    allotmentAction(ipo, 'allotment', { date: '2026-12-19', time: '00:00' }),
    action,
  )
  for (const tab of ['open', 'upcoming', 'closed', 'all']) {
    assert.equal(allotmentAction(ipo, tab, cutoff), null)
  }
})

test('Early closure shows a disabled check until the same cutoff', () => {
  for (const status of ['CLOSED', 'PROCESSING']) {
    const closed = { ...ipo, status }
    assert.deepEqual(allotmentAction(closed, 'allotment', before), {
      opensOn: '2026-12-18',
    })
    assert.ok(allotmentAction(closed, 'allotment', cutoff).url)
  }
})

test('Missing dates preserve Apply only for open applications', () => {
  assert.equal(allotmentAction({ status: 'OPEN' }, 'allotment', cutoff), null)
  assert.equal(
    allotmentAction({ status: 'CLOSED' }, 'allotment', cutoff).message,
    'Allotment date pending',
  )
})

test('Registrar names, website fallback and missing links', () => {
  const check = (registrar) =>
    allotmentAction(
      {
        ...ipo,
        details: { ...ipo.details, registrar },
      },
      'allotment',
      cutoff,
    )
  assert.equal(
    check('Bigshare Services Pvt. Ltd.').url,
    'https://ipo.bigshareonline.com/ipo_Status.html',
  )
  assert.equal(
    check({ name: 'KFin Technologies Limited' }).url,
    'https://ris.kfintech.com/ipostatus/ipos.aspx',
  )
  assert.equal(
    check({ website: 'https://example.org/check' }).url,
    'https://example.org/check',
  )
  assert.equal(check({ website: 'javascript:void(0)' }).url, undefined)
  assert.equal(check(null).message, 'Registrar link unavailable')
})
