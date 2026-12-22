import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { mapRawIpoToCanonical } from '../src/utils/ipoFieldMapper.js'
import {
    DASH, toNum, fmtNum, fmtRupees, fmtSignedRupees, fmtCrore, fmtPercent, fmtTimes, fmtUnit, fmtPeriod,
    fmtIncorporation, fmtFact, safeHref, hasThirdPartyRef, stripThirdPartySentences, sortByGmpPercentDesc, freshOfsText, buildKpiView, buildFinancialView, buildDisplayModel,
} from '../src/utils/ipoDisplay.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const readJson = name => JSON.parse(fs.readFileSync(path.join(here, 'fixtures', name), 'utf-8'))

test('D1: numbers are shown with Indian grouping; missing values are a dash', () => {
    assert.equal(fmtNum(40500091), '4,05,00,091')
    assert.equal(fmtNum('40500091.00'), '4,05,00,091')     // the database may return NUMERIC as text
    assert.equal(fmtNum(183.06), '183.06')
    assert.equal(fmtNum(null), DASH)
    assert.equal(fmtNum(''), DASH)
    assert.equal(toNum('₹ 1,500'), 1500)
    assert.equal(toNum(true), null)
    assert.equal(fmtRupees(82), '₹82')
    assert.equal(fmtRupees(null), DASH)
})

test('D2: premium keeps its sign; zero is shown, not hidden', () => {
    assert.equal(fmtSignedRupees(7), '+₹7')
    assert.equal(fmtSignedRupees(-3), '-₹3')
    assert.equal(fmtSignedRupees(0), '₹0')
    assert.equal(fmtSignedRupees(null), DASH)
})

test('D3: crore, percent and times work for new numbers and for text saved by earlier imports', () => {
    assert.equal(fmtCrore(183.06), '₹183.06 Cr')
    assert.equal(fmtCrore('₹ 500.00 Cr'), '₹ 500.00 Cr')    // old text is shown as it was saved
    assert.equal(fmtCrore(0), '₹0 Cr')
    assert.equal(fmtPercent(8.5), '8.5%')
    assert.equal(fmtPercent('21.50%'), '21.5%')
    assert.equal(fmtTimes(3.79), '3.79x')
    assert.equal(fmtTimes('14.25x'), '14.25x')
    assert.equal(fmtTimes(null), DASH)
    assert.equal(fmtUnit(11.65, '%'), '11.65%')
    assert.equal(fmtUnit(7.54, '₹'), '₹7.54')
    assert.equal(fmtUnit(515.16, '₹ crore'), '₹515.16 Cr')
    assert.equal(fmtUnit(2.7, ''), '2.7')
})

test('D4: period and incorporation labels', () => {
    assert.equal(fmtPeriod('2026-06-30'), '30 Jun 2026')
    assert.equal(fmtPeriod('FY26'), 'FY26')
    assert.equal(fmtIncorporation('2019-12'), 'Dec 2019')
    assert.equal(fmtIncorporation('March 2012'), 'March 2012')
    assert.equal(fmtIncorporation(null), DASH)
    assert.equal(fmtFact(164), '164')
    assert.equal(fmtFact(123153), '1,23,153')
    assert.equal(fmtFact('JSW Steel'), 'JSW Steel')
})

test('D5: only http(s) links become clickable (the text comes from pasted JSON)', () => {
    assert.equal(safeHref('https://www.bcsspl.in'), 'https://www.bcsspl.in')
    assert.equal(safeHref('javascript:alert(1)'), null)
    assert.equal(safeHref('www.example.com'), null)
    assert.equal(safeHref(null), null)
})

test('D6: fresh / OFS caption', () => {
    assert.equal(freshOfsText({ fresh_issue: true, ofs_percentage: 0 }), 'Fresh issue')
    assert.equal(freshOfsText({ fresh_issue: true, ofs_percentage: 30 }), 'Fresh issue + 30% OFS')
    assert.equal(freshOfsText({ fresh_issue: false }), '100% offer for sale')
    assert.equal(freshOfsText({ fresh_issue: null }), DASH)
})

test('D7: key indicators - ratios per period become table rows, single values become cards', () => {
    const kpi = mapRawIpoToCanonical(readJson('ipo_chatgpt_sample.json')).details.kpi
    const v = buildKpiView(kpi)
    assert.deepEqual(v.periods, ['2026-06-30', '2026-03-31'])
    assert.deepEqual(v.rows.map(r => r.label), ['ROE', 'ROCE', 'Debt / Equity', 'RoNW', 'PAT margin', 'EBITDA margin'])
    assert.deepEqual(v.rows[0].values, { '2026-06-30': 11.65, '2026-03-31': 29.92 })
    assert.deepEqual(v.cards.map(c => c.label), [
        'Price to book value (P/BV)', 'Pre-IPO EPS', 'Post-IPO EPS', 'Pre-IPO P/E', 'Post-IPO P/E',
        'Pre-IPO promoter holding', 'Post-IPO promoter holding', 'Market capitalisation',
    ])
    const card = key => v.cards.find(c => c.key === key).text
    assert.equal(card('price_to_book'), '2.7')
    assert.equal(card('pre_ipo_eps'), '₹7.54')
    assert.equal(card('pre_ipo_promoter_holding'), '97.78%')
    assert.equal(card('market_capitalization'), '₹515.16 Cr')
})

test('D8: key indicators saved by an earlier import (single values / text) still show, as cards', () => {
    const kpi = mapRawIpoToCanonical(readJson('ipo_sample.json')).details.kpi
    const v = buildKpiView(kpi)
    assert.equal(v.rows.length, 0)
    assert.equal(v.cards.length, 14)
    assert.equal(v.cards.find(c => c.key === 'roe').text, '21.5%')
    // text exactly as the database held it before this change
    const old = buildKpiView({ roe: '21.50%', market_capitalization: '₹ 1,500.00 Cr', price_to_book: '4.20' })
    assert.equal(old.cards.find(c => c.key === 'roe').text, '21.5%')
    assert.equal(old.cards.find(c => c.key === 'market_capitalization').text, '₹ 1,500.00 Cr')
    assert.equal(old.cards.find(c => c.key === 'price_to_book').text, '4.2')
    assert.equal(buildKpiView(null).cards.length, 14)
})

test('D9: financial table - net profit, ROE and ROCE show; a metric nobody reported is not a row of dashes', () => {
    const fin = mapRawIpoToCanonical(readJson('ipo_chatgpt_sample.json')).details.financials
    const v = buildFinancialView(fin)
    assert.deepEqual(v.periods, ['FY24', 'FY25', 'FY26'])
    assert.deepEqual(v.rows.map(r => r.label), ['Total Income', 'Net Profit / PAT', 'EBITDA', 'Borrowings', 'ROE', 'ROCE', 'Debt / Equity', 'Total Assets'])
    const net = v.rows.find(r => r.key === 'net_profit')
    assert.deepEqual(net.cells.map(c => c.text), ['21.14', '28.67', '30.54'])
    const roe = v.rows.find(r => r.key === 'roe')
    assert.deepEqual(roe.cells.map(c => c.text), [DASH, DASH, '29.92%'])

    const sparse = buildFinancialView({ periods: { FY25: { total_income: 10, net_profit: null, roe: null } } })
    assert.deepEqual(sparse.rows.map(r => r.key), ['total_income'])
    assert.deepEqual(buildFinancialView(null), { periods: [], rows: [] })
})

test('D10: extra financial metrics found in the data are shown with a readable label', () => {
    const fin = mapRawIpoToCanonical({ ipo_details: { ipo_name: 'X' }, financials: { periods: { FY26: { total_income: 5, net_worth: 12.5, reserves_and_surplus: 3 } } } }).details.financials
    const v = buildFinancialView(fin)
    assert.deepEqual(v.rows.map(r => r.label), ['Total Income', 'Net worth', 'Reserves and surplus'])
})

test('D11: one display model reads both the database row and the import preview', () => {
    const canonical = mapRawIpoToCanonical(readJson('ipo_chatgpt_sample.json'))
    const fromPreview = buildDisplayModel({ ipo_price: canonical.ipo_price, start_date: canonical.start_date, end_date: canonical.end_date, details: canonical.details })
    // what the database function stores, and what the page then reads back
    const row = {
        ...canonical.details,
        gmp_data: canonical.details.gmp, subscription_data: canonical.details.subscription, kpi_data: canonical.details.kpi,
        financials_data: canonical.details.financials, faq_data: canonical.details.faq,
    }
    delete row.gmp; delete row.subscription; delete row.kpi; delete row.financials; delete row.faq
    const fromDb = buildDisplayModel({ ipo_price: canonical.ipo_price, start_date: canonical.start_date, end_date: canonical.end_date, details: row })
    assert.deepEqual(fromDb.gmp, fromPreview.gmp)
    assert.deepEqual(fromDb.sub, fromPreview.sub)
    assert.deepEqual(fromDb.kpi, fromPreview.kpi)
    assert.deepEqual(fromDb.fin, fromPreview.fin)
    assert.equal(fromDb.faqs.length, 9)
    assert.equal(buildDisplayModel({}).lots.length, 0)
})

test('D12: third-party tracker names and inline URLs are detected and stripped from public prose', () => {
    assert.equal(
        hasThirdPartyRef('IPOGyani displayed overall subscription of 0.43x.'),
        true,
    )
    assert.equal(
        hasThirdPartyRef('IPO Gyani displays total subscription of 3.79x.'),
        true,
    )
    assert.equal(hasThirdPartyRef('Updated on Chittorgarh 2m ago'), true)
    assert.equal(hasThirdPartyRef('Day 2 - Live'), false)
    assert.equal(hasThirdPartyRef('2m ago'), false)
    assert.equal(
        stripThirdPartySentences(
            'IPOGyani displayed overall subscription of 0.43x. Category-wise live subscription figures were not available in its tracker at the time checked. Subscription figures may change during the bidding period.',
        ),
        'Category-wise live subscription figures were not available in its tracker at the time checked. Subscription figures may change during the bidding period.',
    )
    assert.equal(
        stripThirdPartySentences(
            'Bombay Coated processes steel coils. Source: https://example.com/ipo.',
        ),
        'Bombay Coated processes steel coils.',
    )
    assert.equal(
        stripThirdPartySentences('The company operates 4 plants in India.'),
        'The company operates 4 plants in India.',
    )
    assert.equal(stripThirdPartySentences(null), '')
})

test('D13: sortByGmpPercentDesc orders IPOs high to low by GMP %, keeping missing values last and ties stable', () => {
    const items = [
        { id: 'none-1', details: { gmp_data: {} } },
        { id: 'low', details: { gmp_data: { premium_percentage: 2.5 } } },
        { id: 'neg', details: { gmp_data: { premium_percentage: -4 } } },
        { id: 'high-a', details: { gmp_data: { premium_percentage: '18.5%' } } },
        { id: 'zero', details: { gmp_data: { premium_percentage: 0 } } },
        { id: 'high-b', details: { gmp_data: { premium_percentage: 18.5 } } },
        { id: 'none-2', details: null },
    ]
    const sorted = sortByGmpPercentDesc(items)
    assert.deepEqual(
        sorted.map((x) => x.id),
        ['high-a', 'high-b', 'low', 'zero', 'neg', 'none-1', 'none-2'],
    )
    assert.equal(items[0].id, 'none-1')
    assert.deepEqual(sortByGmpPercentDesc(null), [])
})



