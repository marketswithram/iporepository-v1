/**
 * ipoNormalizers.js
 * Small dependency-free helpers shared by the IPO JSON import code (schema, mapper, missing-field review).
 *
 * Rules (kept from the original mapper):
 *  - 0 and false are real values, never "missing".
 *  - null is never turned into 0.
 *  - Descriptive strings such as "2m ago" are never turned into numbers.
 *  - Date-only values stay YYYY-MM-DD.
 */

export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** true for undefined, null, '' (after trim), [] and {}. 0 and false are NOT blank. */
export function isBlank(value) {
    if (value === undefined || value === null) return true
    if (typeof value === 'string') return value.trim() === ''
    if (Array.isArray(value)) return value.length === 0
    if (typeof value === 'object') return Object.keys(value).length === 0
    return false
}

// ── dates ───────────────────────────────────────────────────────────────────

/**
 * Safely parse a date-only string (YYYY-MM-DD) or common date formats.
 * Avoids browser timezone offset issues by treating pure dates as calendar dates.
 * Returns the original string when it cannot be understood (so the validator can report it).
 */
export function normalizeDate(value) {
    if (value === null || value === undefined) return null
    const str = String(value).trim()
    if (!str || str.toLowerCase() === 'null' || str === '-') return null

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str

    // DD-MM-YYYY or DD/MM/YYYY
    const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
    if (dmyMatch) {
        const [, day, month, year] = dmyMatch
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    }

    // Try Date parsing
    const d = new Date(str)
    if (!isNaN(d.getTime())) {
        const y = d.getFullYear()
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        return `${y}-${m}-${day}`
    }

    return str // Return original string if unparseable date
}

/** True only for a real calendar date written as YYYY-MM-DD (rejects 2026-02-31). */
export function isValidCalendarDate(dateStr) {
    if (!dateStr || typeof dateStr !== 'string') return false
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!match) return false

    const year = parseInt(match[1], 10)
    const month = parseInt(match[2], 10) - 1
    const day = parseInt(match[3], 10)

    const d = new Date(Date.UTC(year, month, day))
    return d.getUTCFullYear() === year && d.getUTCMonth() === month && d.getUTCDate() === day
}

/** A valid YYYY-MM-DD date, or null. Used for optional dates (the database cast would fail on junk). */
export function parseIsoDate(value) {
    const d = normalizeDate(value)
    return d && isValidCalendarDate(d) ? d : null
}

// ── numbers / text / lists ──────────────────────────────────────────────────

/**
 * Safely extract a number without losing 0 or treating strings like "2m ago" as numbers.
 * Also accepts display strings ChatGPT sometimes returns: "₹ 1,500.00 Cr", "8.5%", "3.79x", "Rs 125".
 */
export function normalizeNumber(value) {
    if (value === null || value === undefined) return null
    if (typeof value === 'number') return Number.isFinite(value) ? value : null
    if (typeof value === 'boolean') return null
    const str = String(value).trim()
    if (str === '' || str === '-' || /^(null|n\/?a|na|nil|none|--+)$/i.test(str)) return null

    // If it's a relative time or text description, do NOT parse as number
    if (/ago|hour|min|day|sec|week|month|year/i.test(str)) return null

    // Strip currency symbols, commas and spaces, then one trailing unit (%, x, times, Cr, crore)
    const cleaned = str
        .replace(/[₹$,\s]/g, '')
        .replace(/^rs\.?/i, '')
        .replace(/(%|x|times|cr|crores?)$/i, '')
    if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
        const num = parseFloat(cleaned)
        return Number.isFinite(num) ? num : null
    }
    return null
}

/** A whole number, or null (182.5 shares per lot is not valid). */
export function normalizeInt(value) {
    const n = normalizeNumber(value)
    if (n === null) return null
    return Number.isInteger(n) ? n : null
}

export function normalizeString(value) {
    if (value === null || value === undefined) return null
    const str = String(value).trim()
    return str === '' ? null : str
}

export function normalizeArray(value) {
    if (value === null || value === undefined) return []
    if (Array.isArray(value)) return value
    if (typeof value === 'string') {
        const trimmed = value.trim()
        if (!trimmed) return []
        // Split on comma or newline if string
        return trimmed.split(/,\s*|\n+/).map(s => s.trim()).filter(Boolean)
    }
    return [value]
}

/** Array of non-empty strings (objects with a name are reduced to the name). */
export function normalizeList(value) {
    return normalizeArray(value)
        .map(v => {
            if (v === null || v === undefined) return ''
            if (typeof v === 'object') return String(v.name ?? v.title ?? v.label ?? JSON.stringify(v))
            return String(v)
        })
        .map(s => s.trim())
        .filter(Boolean)
}

/** true / false, or null when it is not clearly a yes/no. */
export function normalizeBool(value) {
    if (typeof value === 'boolean') return value
    if (value === null || value === undefined) return null
    const s = String(value).trim().toLowerCase()
    if (['true', 'yes', 'y', '1'].includes(s)) return true
    if (['false', 'no', 'n', '0'].includes(s)) return false
    return null
}

/**
 * A ratio / KPI value: a number, or a { period: number } map (ROE for each reporting period).
 * Returns null when there is no number anywhere, so it counts as missing.
 */
export function normalizeMetric(value) {
    if (value === null || value === undefined) return null
    if (typeof value === 'object' && !Array.isArray(value)) {
        const out = {}
        let any = false
        for (const [k, v] of Object.entries(value)) {
            const n = normalizeNumber(v)
            out[k] = n
            if (n !== null) any = true
        }
        return any ? out : null
    }
    return normalizeNumber(value)
}

/** 183.06 -> "₹183.06 Cr" (the text the IPO page shows for issue sizes). */
export function formatCroreText(n) {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return null
    return `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} Cr`
}

/** "₹183.06 Cr" text from a number or an existing display string; null when there is no number in it. */
export function normalizeCroreText(value) {
    const n = normalizeNumber(value)
    return n === null ? null : formatCroreText(n)
}

/** 100 -> 100, "2.5" -> 2.5; used by derived fields. */
export function round2(n) {
    return Math.round(n * 100) / 100
}

// ── labels ──────────────────────────────────────────────────────────────────

const capitalise = s => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

/**
 * "authorised_service_partner_of" -> "Authorised service partner of".
 * "employees_as_of_2026_06_30"   -> "Employees (as of 30 Jun 2026)".
 */
export function humanizeKey(key) {
    const k = String(key ?? '').trim()
    const asOf = k.match(/^(.*?)_as_of_(\d{4})_(\d{2})_(\d{2})$/)
    if (asOf) {
        const [, base, y, m, d] = asOf
        const month = MONTH_NAMES[parseInt(m, 10) - 1] ?? m
        return `${capitalise(base.replace(/_/g, ' ').trim())} (as of ${parseInt(d, 10)} ${month} ${y})`
    }
    return capitalise(k.replace(/_/g, ' ').replace(/\s+/g, ' ').trim())
}

// ── object paths ────────────────────────────────────────────────────────────

/** getByPath({a:{b:1}}, 'a.b') -> 1 ; undefined when any step is missing. */
export function getByPath(obj, path) {
    if (obj === null || obj === undefined) return undefined
    let cur = obj
    for (const key of String(path).split('.')) {
        if (cur === null || typeof cur !== 'object') return undefined
        cur = cur[key]
        if (cur === undefined) return undefined
    }
    return cur
}

/** Same as setByPath but returns a modified copy and leaves obj untouched (for React state). */
export function setByPathImmutable(obj, path, value) {
    const keys = String(path).split('.')
    const rec = (cur, i) => {
        const copy = Array.isArray(cur) ? [...cur] : { ...(cur && typeof cur === 'object' ? cur : {}) }
        copy[keys[i]] = i === keys.length - 1 ? value : rec(cur?.[keys[i]], i + 1)
        return copy
    }
    return rec(obj, 0)
}

/** Sets obj.a.b = value, creating the objects on the way. Mutates obj and returns it. */
export function setByPath(obj, path, value) {
    const keys = String(path).split('.')
    let cur = obj
    for (let i = 0; i < keys.length - 1; i++) {
        const k = keys[i]
        if (cur[k] === null || typeof cur[k] !== 'object' || Array.isArray(cur[k])) cur[k] = {}
        cur = cur[k]
    }
    cur[keys[keys.length - 1]] = value
    return obj
}


