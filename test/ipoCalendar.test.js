import test from 'node:test'
import assert from 'node:assert/strict'

import {
    EVENT_TYPE, parseIsoDate, normalizeIso, addDaysIso, daysBetweenIso, todayIso, shiftMonth, monthLabel,
    getMonthGrid, expandIpoEvents, eventTag, describeEvent, validateSchedule,
} from '../src/utils/ipoCalendar.js'

const ipo = (over = {}) => ({
    id: 'ipo-1', ipo_code: 'IPO1001', ipo_name: 'Alpha Ltd', status: 'OPEN',
    start_date: '2026-10-29', end_date: '2026-11-02', listing_date: '2026-11-05', ...over,
})

const datesOf = (map, type) =>
    [...map.entries()].filter(([, ev]) => ev.some(e => e.type === type)).map(([d]) => d).sort()

test('C1: dates are read as plain calendar days and invalid ones are rejected', () => {
    assert.deepEqual(parseIsoDate('2026-10-29'), { y: 2026, m: 10, d: 29 })
    assert.deepEqual(parseIsoDate('2026-10-29T18:30:00Z'), { y: 2026, m: 10, d: 29 })
    assert.equal(parseIsoDate('2026-02-30'), null)
    assert.equal(parseIsoDate('29/10/2026'), null)
    assert.equal(parseIsoDate(null), null)
    assert.equal(normalizeIso('2026-1-5'), null)
    assert.equal(normalizeIso('2026-01-05'), '2026-01-05')
})

test('C2: day arithmetic crosses month and year ends', () => {
    assert.equal(addDaysIso('2026-10-31', 1), '2026-11-01')
    assert.equal(addDaysIso('2026-12-31', 1), '2027-01-01')
    assert.equal(addDaysIso('2026-03-01', -1), '2026-02-28')
    assert.equal(daysBetweenIso('2026-10-29', '2026-11-02'), 4)
    assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, month: 0 })
    assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, month: 11 })
    assert.equal(monthLabel(2026, 10), 'November 2026')
})

test('C3: "today" is the Indian date, not the UTC date', () => {
    // 20:00 UTC on 28 Oct is already 29 Oct 01:30 in India
    assert.equal(todayIso(new Date('2026-10-28T20:00:00Z')), '2026-10-29')
    assert.equal(todayIso(new Date('2026-10-28T10:00:00Z')), '2026-10-28')
})

test('C4: the month grid is full Monday-first weeks', () => {
    // 1 Nov 2026 is a Sunday: the first week starts on Monday 26 Oct
    const nov = getMonthGrid(2026, 10)
    assert.equal(nov.weeks.length, 6)
    assert.ok(nov.weeks.every(w => w.length === 7))
    assert.equal(nov.from, '2026-10-26')
    assert.equal(nov.to, '2026-12-06')
    assert.equal(nov.weeks[0][0].inMonth, false)
    assert.equal(nov.weeks[0][6].iso, '2026-11-01')
    assert.equal(nov.weeks[0][6].inMonth, true)
    assert.equal(nov.weeks[5][6].inMonth, false)

    // February 2027 starts on a Monday and has 28 days: exactly 4 weeks, no padding
    const feb = getMonthGrid(2027, 1)
    assert.equal(feb.weeks.length, 4)
    assert.equal(feb.from, '2027-02-01')
    assert.equal(feb.to, '2027-02-28')
    assert.ok(feb.weeks.flat().every(c => c.inMonth))
})

test('C5: bidding shows on every day from open to close; listing shows again on its own day', () => {
    // The IPO from the brief: opens 29 Oct 2026, closes 2 Nov 2026, lists 5 Nov 2026
    const events = expandIpoEvents([ipo()], { from: '2026-10-26', to: '2026-12-06' })
    assert.deepEqual(datesOf(events, EVENT_TYPE.BIDDING),
        ['2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02'])
    assert.deepEqual(datesOf(events, EVENT_TYPE.LISTING), ['2026-11-05'])

    const phases = ['2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']
        .map(d => events.get(d)[0].phase)
    assert.deepEqual(phases, ['OPEN', 'MID', 'MID', 'MID', 'CLOSE'])
    assert.equal(events.get('2026-11-05')[0].type, EVENT_TYPE.LISTING)
    assert.equal(events.get('2026-11-03'), undefined)   // between close and listing nothing is shown
})

test('C6: entries are cut to the visible range, even when the window starts before it', () => {
    const events = expandIpoEvents([ipo()], { from: '2026-11-01', to: '2026-11-30' })
    assert.deepEqual(datesOf(events, EVENT_TYPE.BIDDING), ['2026-11-01', '2026-11-02'])
    // the first visible day is day 4 of 5, not the opening day
    const first = events.get('2026-11-01')[0]
    assert.equal(first.dayNumber, 4)
    assert.equal(first.totalDays, 5)
    assert.equal(first.phase, 'MID')
    assert.equal(describeEvent(first), 'Bidding open (day 4 of 5)')
    assert.equal(describeEvent(events.get('2026-11-02')[0]), 'Bidding closes (day 5 of 5)')
    assert.equal(describeEvent(events.get('2026-11-05')[0]), 'Listing day')
    assert.equal(eventTag(events.get('2026-11-05')[0]), 'Listing')
})

test('C7: draft and cancelled IPOs are never shown', () => {
    const rows = [ipo({ id: 'a', status: 'DRAFT' }), ipo({ id: 'b', status: 'CANCELLED' }), ipo({ id: 'c', status: 'cancelled' })]
    assert.equal(expandIpoEvents(rows, { from: '2026-10-01', to: '2026-12-31' }).size, 0)
})

test('C8: incomplete dates are handled without errors', () => {
    const range = { from: '2026-10-01', to: '2026-12-31' }

    // no close date: a single bidding day
    const noClose = expandIpoEvents([ipo({ end_date: null, listing_date: null })], range)
    assert.deepEqual(datesOf(noClose, EVENT_TYPE.BIDDING), ['2026-10-29'])
    assert.equal(noClose.get('2026-10-29')[0].phase, 'OPEN_CLOSE')
    assert.equal(describeEvent(noClose.get('2026-10-29')[0]), 'Bidding opens and closes today')

    // no open date: placed on the close day
    const noOpen = expandIpoEvents([ipo({ start_date: null, listing_date: null })], range)
    assert.deepEqual(datesOf(noOpen, EVENT_TYPE.BIDDING), ['2026-11-02'])

    // close before open (bad data): one day, no endless loop
    const reversed = expandIpoEvents([ipo({ start_date: '2026-11-02', end_date: '2026-10-29', listing_date: null })], range)
    assert.deepEqual(datesOf(reversed, EVENT_TYPE.BIDDING), ['2026-11-02'])

    // only a listing date
    const listingOnly = expandIpoEvents([ipo({ start_date: null, end_date: null })], range)
    assert.deepEqual(datesOf(listingOnly, EVENT_TYPE.BIDDING), [])
    assert.deepEqual(datesOf(listingOnly, EVENT_TYPE.LISTING), ['2026-11-05'])

    // invalid range / empty input
    assert.equal(expandIpoEvents([ipo()], { from: '2026-12-01', to: '2026-11-01' }).size, 0)
    assert.equal(expandIpoEvents(null, range).size, 0)
})

test('C9: two IPOs on one day are listed bidding first, then listings, by name', () => {
    const rows = [
        ipo({ id: 'z', ipo_name: 'Zeta', start_date: '2026-11-05', end_date: '2026-11-05', listing_date: null }),
        ipo({ id: 'a', ipo_name: 'Alpha', start_date: '2026-10-29', end_date: '2026-11-02', listing_date: '2026-11-05' }),
        ipo({ id: 'b', ipo_name: 'Beta', start_date: '2026-11-05', end_date: '2026-11-06', listing_date: null }),
    ]
    const day = expandIpoEvents(rows, { from: '2026-11-01', to: '2026-11-30' }).get('2026-11-05')
    assert.deepEqual(day.map(e => `${e.type}:${e.name}`), ['BIDDING:Beta', 'BIDDING:Zeta', 'LISTING:Alpha'])
})

test('C10: the segment falls back from market segment to IPO type', () => {
    const events = expandIpoEvents([
        ipo({ market_segment: null, ipo_type: 'SME', listing_date: null }),
    ], { from: '2026-10-29', to: '2026-10-29' })
    assert.equal(events.get('2026-10-29')[0].segment, 'SME')
})

test('C11: schedule rules - close after open, listing after close', () => {
    assert.equal(validateSchedule({ startDate: '2026-10-29', endDate: '2026-11-02', listingDate: '2026-11-05' }), '')
    assert.equal(validateSchedule({ startDate: '2026-10-29', endDate: '2026-11-02', listingDate: '' }), '')
    assert.equal(validateSchedule({ startDate: '2026-10-29', endDate: '2026-10-29', listingDate: '2026-10-29' }), '')   // same-day is allowed
    assert.ok(validateSchedule({ startDate: '', endDate: '2026-11-02' }))
    assert.ok(validateSchedule({ startDate: '2026-11-02', endDate: '2026-10-29' }))
    assert.ok(validateSchedule({ startDate: '2026-10-29', endDate: '2026-11-02', listingDate: '2026-11-01' }))
})


