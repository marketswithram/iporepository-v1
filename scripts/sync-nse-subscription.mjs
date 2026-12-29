#!/usr/bin/env node
/**
 * sync-nse-subscription.mjs
 *
 * Fetches live combined (NSE + BSE) IPO subscription figures from NSE India for every
 * OPEN IPO that has `ipo_details.nse_symbol` configured, and updates
 * `ipo_details.subscription_data` and `ipo_details.subscription_synced_at` in Supabase.
 *
 * Env vars required:
 *   SUPABASE_URL (or VITE_SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Optional flags:
 *   --all       Sync every OPEN IPO with nse_symbol regardless of today's bidding window
 *   --symbol=X  Sync only the given NSE symbol
 *   --dry-run   Parse and log figures without writing to Supabase
 */
import { createClient } from '@supabase/supabase-js'
import {
  mergeSubscriptionData,
  parseNseSubscription,
} from '../src/utils/nseSubscription.js'

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

const args = new Set(process.argv.slice(2))
const SYNC_ALL = args.has('--all')
const DRY_RUN = args.has('--dry-run')
const symbolArg = process.argv.find((a) => a.startsWith('--symbol='))
const ONLY_SYMBOL = symbolArg ? symbolArg.slice('--symbol='.length).trim().toUpperCase() : null

const NSE_HOSTS = ['https://www.nseindia.com', 'https://www.nseindia.in']
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Cache-Control': 'no-cache',
  Pragma: 'no-cache',
}

function todayIst() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function extractCookies(response) {
  const raw =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : []
  return raw.map((c) => c.split(';')[0]).filter(Boolean)
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function createNseSession(host) {
  const res = await fetchWithTimeout(`${host}/`, {
    headers: {
      ...BROWSER_HEADERS,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  })
  const cookies = extractCookies(res)
  // Also prime the market-data page cookie when available
  try {
    const res2 = await fetchWithTimeout(
      `${host}/market-data/all-upcoming-issues-ipo`,
      {
        headers: {
          ...BROWSER_HEADERS,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          ...(cookies.length ? { Cookie: cookies.join('; ') } : {}),
        },
      },
    )
    const more = extractCookies(res2)
    return [...new Set([...cookies, ...more])].join('; ')
  } catch {
    return cookies.join('; ')
  }
}

async function fetchNseIssuePayload(symbol, series = 'EQ') {
  let lastError = null
  for (const host of NSE_HOSTS) {
    try {
      const cookieHeader = await createNseSession(host)
      const apiUrl = `${host}/api/ipo-detail?symbol=${encodeURIComponent(symbol)}&series=${encodeURIComponent(series)}`
      const referer = `${host}/market-data/issue-information?symbol=${encodeURIComponent(symbol)}&series=${encodeURIComponent(series)}&type=Active`
      const res = await fetchWithTimeout(apiUrl, {
        headers: {
          ...BROWSER_HEADERS,
          Referer: referer,
          ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        },
      })
      if (!res.ok) {
        lastError = new Error(`HTTP ${res.status} from ${apiUrl}`)
        continue
      }
      const json = await res.json()
      return json
    } catch (err) {
      lastError = err
    }
    await sleep(800)
  }
  throw lastError || new Error(`Failed to fetch NSE data for ${symbol}`)
}

function buildFallbackOffered(row) {
  let totalShares = null
  let source = null

  // Prefer issue_size / price (reflects net issue size more closely than post-pre shares,
  // which can include pre-existing/promoter/bonus differences on SME issues).
  const price = Number(row.cutoff_price) || Number(row.max_price) || 0
  const rawSize = String(row.issue_size || '')
  const m = rawSize.match(/([\d,.]+)\s*(cr|crore|lakh|lac)?/i)
  if (m && price > 0) {
    const amount = Number(m[1].replace(/,/g, ''))
    const unit = (m[2] || '').toLowerCase()
    const rupees = unit.startsWith('cr')
      ? amount * 1e7
      : unit.startsWith('la')
        ? amount * 1e5
        : amount
    if (Number.isFinite(rupees) && rupees > 0) {
      totalShares = rupees / price
      source = 'issue_size/price'
    }
  }

  if (!(totalShares > 0)) {
    const pre = Number(row.pre_issue_shares)
    const post = Number(row.post_issue_shares)
    if (post > pre && pre > 0) {
      totalShares = post - pre
      source = 'post-pre'
    }
  }

  if (!(totalShares > 0)) return null
  const quota = row.reservation_quota || {}
  const pct = (v) => {
    const n = Number(String(v ?? '').replace(/%/g, '').trim())
    return Number.isFinite(n) && n > 0 ? n / 100 : null
  }
  const qibPct = pct(quota.qib_percentage ?? quota.qib)
  const niiPct = pct(quota.nii_percentage ?? quota.nii)
  const retPct = pct(quota.retail_percentage ?? quota.retail)

  return {
    source,
    total: totalShares,
    qib: qibPct ? totalShares * qibPct : null,
    nii: niiPct ? totalShares * niiPct : null,
    retail: retPct ? totalShares * retPct : null,
  }
}

async function main() {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error(
      'Missing SUPABASE_URL (or VITE_SUPABASE_URL) and/or SUPABASE_SERVICE_ROLE_KEY.',
    )
    process.exit(1)
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: rows, error } = await supabase
    .from('ipo_details')
    .select(
      `
      ipo_id,
      nse_symbol,
      nse_series,
      ipo_type,
      market_segment,
      listing_date,
      issue_size,
      max_price,
      cutoff_price,
      pre_issue_shares,
      post_issue_shares,
      reservation_quota,
      subscription_data,
      ipos!inner ( id, ipo_name, status, start_date, end_date )
    `,
    )
    .not('nse_symbol', 'is', null)
    .eq('ipos.status', 'OPEN')

  if (error) {
    console.error('Failed to query open IPOs:', error.message)
    process.exit(1)
  }

  const today = todayIst()
  const targets = (rows ?? []).filter((row) => {
    const sym = String(row.nse_symbol || '').trim().toUpperCase()
    if (!sym) return false
    if (ONLY_SYMBOL && sym !== ONLY_SYMBOL) return false
    if (ONLY_SYMBOL) return true
    const listingDate = String(row.listing_date || '').slice(0, 10)
    if (listingDate && listingDate <= today) {
      console.log(
        `[SKIP] ${row.ipos?.ipo_name || sym} (${sym}): listing date ${listingDate} already reached/passed (today IST ${today}).`,
      )
      return false
    }
    if (SYNC_ALL) return true
    const start = String(row.ipos?.start_date || '').slice(0, 10)
    const end = String(row.ipos?.end_date || '').slice(0, 10)
    if (!start || !end) return true
    const inWindow = start <= today && today <= end
    if (!inWindow) {
      console.log(
        `[SKIP] ${row.ipos?.ipo_name || sym} (${sym}): bidding window ${start}..${end} does not include today IST ${today}.`,
      )
    }
    return inWindow
  })

  if (targets.length === 0) {
    console.log(
      `No active OPEN IPOs with nse_symbol to sync (today IST: ${today}).`,
    )
    return
  }

  console.log(`Syncing ${targets.length} IPO(s) (today IST: ${today})...`)
  let updatedCount = 0
  let failedCount = 0

  for (const row of targets) {
    const symbol = String(row.nse_symbol).trim().toUpperCase()
    const isSme = /\bsme\b/i.test(
      `${row.ipo_type || ''} ${row.market_segment || ''}`,
    )
    const rawSeries = String(row.nse_series || '').trim().toUpperCase()
    const series =
      rawSeries && !(isSme && rawSeries === 'EQ')
        ? rawSeries
        : isSme
          ? 'SM'
          : 'EQ'
    const name = row.ipos?.ipo_name || symbol

    try {
      const fallbackOffered = buildFallbackOffered(row)
      let usedSeries = series
      let payload = await fetchNseIssuePayload(symbol, usedSeries)
      let parsed = parseNseSubscription(payload, fallbackOffered)
      // Fallback between SM and EQ if NSE returns no usable figures for the first series.
      const altSeries = usedSeries === 'SM' ? 'EQ' : 'SM'
      if (!parsed || (isSme && !(parsed.total > 0))) {
        try {
          const altPayload = await fetchNseIssuePayload(symbol, altSeries)
          const altParsed = parseNseSubscription(altPayload, fallbackOffered)
          if (altParsed && (!parsed || altParsed.total > 0)) {
            payload = altPayload
            parsed = altParsed
            usedSeries = altSeries
          }
        } catch {
          // Keep the first response if fallback series is unavailable.
        }
      }
      if (!parsed) {
        console.warn(`[SKIP] ${name} (${symbol}/${usedSeries}): No subscription figures found in response.`)
        continue
      }
      if (isSme && !(parsed.total > 0)) {
        console.warn(
          `[DEBUG] ${name} (${symbol}/${usedSeries}) raw activeCat:`,
          JSON.stringify(payload.activeCat?.dataList ?? []).slice(0, 1500),
        )
        console.warn(
          `[DEBUG] ${name} (${symbol}/${usedSeries}) raw bidDetails:`,
          JSON.stringify(payload.bidDetails ?? []).slice(0, 1500),
        )
      }

      const merged = mergeSubscriptionData(row.subscription_data, parsed)
      console.log(
        `[OK] ${name} (${symbol}/${usedSeries}): Total=${merged.total}x QIB=${merged.qib}x NII=${merged.nii}x RII=${merged.retail}x EMP=${merged.employees ?? '-'} (as_of=${merged.as_of ?? 'n/a'})`,
      )

      if (!DRY_RUN) {
        const { error: updateErr } = await supabase
          .from('ipo_details')
          .update({
            subscription_data: merged,
            subscription_synced_at: new Date().toISOString(),
          })
          .eq('ipo_id', row.ipo_id)
        if (updateErr) throw updateErr
      }
      updatedCount += 1
    } catch (err) {
      failedCount += 1
      console.error(`[FAIL] ${name} (${symbol}):`, err?.message || err)
    }

    await sleep(1000)
  }

  console.log(
    `Done. Updated: ${updatedCount}, Failed: ${failedCount}${DRY_RUN ? ' (dry-run)' : ''}.`,
  )
  // Fail the workflow only if every single target failed
  if (updatedCount === 0 && failedCount > 0) {
    process.exit(1)
  }
}

main().catch((err) => {
  console.error('Unexpected sync error:', err)
  process.exit(1)
})
