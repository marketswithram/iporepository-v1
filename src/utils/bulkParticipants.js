/**
 * bulkParticipants.js
 * ====================
 * The rules behind the admin's "Bulk add participants" popup (/admin/ipos/:ipoId).
 * The database function admin_bulk_add_ipo_participations (migration 020) enforces the same rules;
 * these helpers only drive what the popup shows.
 *
 * Paste format - one participant per line, columns separated by TAB (straight from Excel) or comma:
 *
 *     [S.No]  Name  Amount  [Applied From]
 *
 *   - the S.No column is optional and ignored; a header line is ignored
 *   - Name: a registered user's full name or username (matching ignores case, spaces and "_")
 *   - Amount: money contributed (₹ and thousands separators are fine when tab-separated)
 *   - Applied From: optional. A BLANK cell means "same as the row above" (the way the workbook marks
 *     people who applied together). Rows that end up with the same Applied From are ONE JOINT SET.
 *
 * Every participant is added as their OWN application (investor = applied from = themselves), so
 * there is no 80/20 account-holder split and the "one application per user per IPO" rule is never
 * hit. A joint set is recorded in the application number (e.g. JOINT-KAMAL), so it stays visible.
 */
import { normalizeNumber } from './ipoNormalizers.js'

/** lower-case, "_" and runs of spaces become one space: "Sandhib_Frnd_Ann" == "sandhib frnd ann" */
export const normName = (v) =>
  String(v ?? '')
    .toLowerCase()
    .replace(/[_\s]+/g, ' ')
    .trim()

const isHeader = (cells) =>
  /^(s\.?\s*no\.?#?|sr\.?\s*no\.?|serial|name|investor name|participant)$/i.test(
    cells[0].trim(),
  ) ||
  (cells[1] != null &&
    /^(name|investor name|participant)$/i.test(cells[1].trim()))

/**
 * Parse the pasted text.
 * @param {string} text
 * @returns {{rows: Array<{line:number, name:string, amount:number|null, appliedFrom:string, error:string}>}}
 */
export function parseBulkParticipants(text) {
  const rows = []
  let lastAppliedFrom = ''
  const lines = String(text ?? '').split(/\r?\n/)

  lines.forEach((raw, index) => {
    if (!raw.trim()) return
    const cells = (raw.includes('\t') ? raw.split('\t') : raw.split(',')).map(
      (c) => c.trim(),
    )
    if (isHeader(cells)) return // optional leading S.No: a whole number followed by a name that is not a number

    if (
      cells.length >= 3 &&
      /^\d+$/.test(cells[0]) &&
      normalizeNumber(cells[1]) === null
    ) {
      cells.shift()
    }

    const name = cells[0] ?? ''
    const amountRaw = cells[1] ?? ''
    const amountNum = normalizeNumber(amountRaw)
    const amount =
      amountNum !== null && amountNum > 0
        ? Math.round(amountNum * 100) / 100
        : null

    let appliedFrom = cells[2] ?? ''
    if (appliedFrom) lastAppliedFrom = appliedFrom
    else appliedFrom = lastAppliedFrom

    let error = ''
    if (!name) error = 'Name is missing'
    else if (amount === null) error = 'Amount must be a number above zero'

    rows.push({ line: index + 1, name, amount, appliedFrom, error })
  }) // fill-down only applies when the sheet actually has an Applied From column

  const anyAppliedFrom = rows.some((r) => r.appliedFrom)
  return {
    rows: anyAppliedFrom ? rows : rows.map((r) => ({ ...r, appliedFrom: '' })),
  }
}

const slug = (v, max = 30) =>
  String(v ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)

/** Application number rule (same as the Apply page): 3-50 chars, letters / numbers / / _ - only. */
const APP_NO = /^[A-Za-z0-9/_-]{3,50}$/

/**
 * The application number saved for one participant.
 *   joint set  -> JOINT-<APPLIED FROM>      (same number for everyone in the set)
 *   otherwise  -> the user's PAN when they have a valid one, else ADDED-<NAME>
 */
export function makeApplicationNumber({ jointWith, appliedFrom, name, pan }) {
  if (jointWith > 1 && slug(appliedFrom)) return `JOINT-${slug(appliedFrom)}`
  const p = String(pan ?? '')
    .trim()
    .toUpperCase()
  if (p && APP_NO.test(p)) return p
  return `ADDED-${slug(name) || 'USER'}`
}

/**
 * Match the parsed rows to registered users and decide what happens to each row.
 *
 * status:  ok | invalid | not_found | ambiguous | already | duplicate
 *
 * @param {Array}  rows         from parseBulkParticipants()
 * @param {Array}  users        [{id, username, full_name, pan_number, is_active}]
 * @param {Iterable<string>} takenUserIds users who already have an application in this IPO
 */
export function matchBulkParticipants(rows, users, takenUserIds = []) {
  const taken = new Set(takenUserIds)
  const active = (users ?? []).filter((u) => u.is_active !== false)
  const seen = new Set() // joint sets: rows sharing the same (normalised) Applied From

  const setSize = new Map()
  for (const r of rows) {
    const key = normName(r.appliedFrom)
    if (key) setSize.set(key, (setSize.get(key) ?? 0) + 1)
  }

  const out = rows.map((r) => {
    const base = {
      ...r,
      user: null,
      applicationNumber: '',
      jointWith: setSize.get(normName(r.appliedFrom)) ?? 0,
    }
    if (r.error) return { ...base, status: 'invalid', message: r.error }

    const key = normName(r.name)
    let found = active.filter((u) => normName(u.full_name) === key)
    if (found.length === 0)
      found = active.filter((u) => normName(u.username) === key)

    if (found.length === 0)
      return {
        ...base,
        status: 'not_found',
        message:
          'No registered user with this name. Register them first, or type their username.',
      }
    if (found.length > 1)
      return {
        ...base,
        status: 'ambiguous',
        message: `${found.length} users have this name. Type the username instead.`,
      }

    const user = found[0]
    if (taken.has(user.id))
      return {
        ...base,
        user,
        status: 'already',
        message: 'Already has an application in this IPO.',
      }
    if (seen.has(user.id))
      return {
        ...base,
        user,
        status: 'duplicate',
        message: 'Listed twice in the pasted text.',
      }
    seen.add(user.id)

    return {
      ...base,
      user,
      status: 'ok',
      message: '',
      applicationNumber: makeApplicationNumber({
        jointWith: base.jointWith,
        appliedFrom: r.appliedFrom,
        name: user.full_name || r.name,
        pan: user.pan_number,
      }),
    }
  })

  const ok = out.filter((r) => r.status === 'ok')
  return {
    rows: out,
    summary: {
      total: out.length,
      ok: ok.length,
      skipped: out.length - ok.length,
      totalAmount: Math.round(ok.reduce((s, r) => s + r.amount, 0) * 100) / 100,
      jointSets: [...setSize.values()].filter((n) => n > 1).length,
    },
  }
}

/** The rows sent to the database: only the OK ones. */
export function buildBulkPayload(matchedRows) {
  return (matchedRows ?? [])
    .filter((r) => r.status === 'ok')
    .map((r) => ({
      user_id: r.user.id,
      amount: r.amount,
      application_number: r.applicationNumber,
    }))
}
