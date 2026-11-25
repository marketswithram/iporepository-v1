/**
 * ipoMissingFields.js - the "what is missing?" review shown before an IPO is created.
 *
 *   reviewIpoImport(json)        -> canonical data + the list of missing fields + JSON keys that were not used
 *   findMissingFields(canonical) -> [{ id, label, group, groupLabel, required, fillable, ... }]
 *   parseFieldInput(field, text) -> turn what the admin typed into a value (or an error message)
 *   applyFieldValue(c, id, v)    -> a copy of the canonical data with that field filled
 *   getUnresolved(...)           -> the missing fields that are neither filled nor ignored
 *
 * Which fields exist, which are required and how they are read all come from ipoSchema.js.
 */
import { IPO_FIELDS, IPO_GROUPS, IPO_SECTIONS, FIELD_BY_ID, isMissingValue, isFillable, emptyValueFor } from './ipoSchema.js'
import { mapRawIpoToCanonical } from './ipoFieldMapper.js'
import { getByPath, setByPathImmutable, isBlank, normalizeNumber, normalizeInt, normalizeDate, isValidCalendarDate, formatCroreText, } from './ipoNormalizers.js'

const GROUP_ORDER = Object.fromEntries(IPO_GROUPS.map((g, i) => [g.id, i]))
const GROUP_LABEL = Object.fromEntries(IPO_GROUPS.map(g => [g.id, g.label]))

/** The value of a field inside the canonical data. */
export function readCanonicalValue(canonical, field) { return getByPath(canonical, field.to[0]) }

export function isFieldMissing(canonical, fieldOrId) {
    const field = typeof fieldOrId === 'string' ? FIELD_BY_ID[fieldOrId] : fieldOrId
    return isMissingValue(field, readCanonicalValue(canonical, field))
}

/** Every field the IPO page shows that has no value yet, grouped in page order. */
export function findMissingFields(canonical) {
    const items = []
    IPO_FIELDS.forEach((field, order) => {
        if (field.flag === false) return
        const value = readCanonicalValue(canonical, field)
        if (!isMissingValue(field, value)) return
        items.push({
            id: field.id,
            label: field.label,
            group: field.group,
            groupLabel: GROUP_LABEL[field.group],
            type: field.type,
            unit: field.unit ?? '',
            hint: field.hint ?? '',
            required: !!field.required,
            fillable: isFillable(field),
            // a date was found but it is not a real date (e.g. 2026-02-31)
            invalidValue: field.type === 'date' && typeof value === 'string' && value.trim() !== '' ? value : null,
            order,
        })
    })
    return items.sort((a, b) => (GROUP_ORDER[a.group] - GROUP_ORDER[b.group]) || (a.order - b.order))
}

/** Problems that cannot be fixed by ignoring a field. */
export function findBlockingIssues(canonical) {
    const issues = []
    const { start_date: start, end_date: end } = canonical ?? {}
    if (isValidCalendarDate(start) && isValidCalendarDate(end) && start > end) {
        issues.push(`The opening date (${start}) is after the closing date (${end}). Correct one of them.`)
    }
    return issues
}

/**
 * Keys of the pasted JSON that hold data but were not imported (usually a misspelt or unknown field name).
 * Empty values (null, "", []) are not reported because nothing is lost.
 */
const KNOWN_BUT_NOT_IMPORTED = new Set(['ipo_details.status', 'ipo_details.price_band.currency', 'gmp.currency'])

export function findUnusedPaths(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return []
    const consumed = new Set(KNOWN_BUT_NOT_IMPORTED)
    for (const f of IPO_FIELDS) for (const p of f.src) consumed.add(p)

    const isConsumed = path => {
        if (consumed.has(path)) return true
        for (const c of consumed) if (path.startsWith(`${c}.`)) return true
        return false
    }

    const unused = []
    const walk = (value, path) => {
        if (isConsumed(path)) return
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`)
            return
        }
        if (!isBlank(value)) unused.push(path)
    }
    for (const section of IPO_SECTIONS) {
        if (raw[section] !== undefined) walk(raw[section], section)
    }
    return unused
}

/** One call for the create screen: map the JSON and find everything the admin should look at. */
export function reviewIpoImport(parsedJson) {
    const canonical = mapRawIpoToCanonical(parsedJson)
    return {
        canonical,
        missing: findMissingFields(canonical),
        unusedPaths: findUnusedPaths(parsedJson),
        blockingIssues: findBlockingIssues(canonical),
    }
}

// ── manual fill ─────────────────────────────────────────────────────────────

/** Text shown in the input of a field that already has a value. */
export function inputTextFor(field, value) {
    if (value === null || value === undefined) return ''
    switch (field.type) {
        case 'list': return Array.isArray(value) ? value.join('\n') : String(value)
        case 'registrar': return value?.name ?? ''
        case 'croreText': return String(normalizeNumber(value) ?? '')
        case 'metric': return typeof value === 'object' ? '' : String(value)
        case 'bool': return typeof value === 'boolean' ? String(value) : ''
        default: return String(value)
    }
}

/**
 * Turn what the admin typed into the value stored for that field.
 * Empty text clears the field. Returns { ok: true, value } or { ok: false, error }.
 */
export function parseFieldInput(field, text) {
    const t = String(text ?? '').trim()
    const ok = value => ({ ok: true, value })
    const fail = error => ({ ok: false, error })

    if (t === '') return ok(emptyValueFor(field.type) ?? null)

    switch (field.type) {
        case 'text':
        case 'longtext':
            return ok(t)
        case 'registrar':
            return ok({ name: t })
        case 'number':
        case 'metric': {
            const n = normalizeNumber(t)
            return n === null ? fail('Enter a number, for example 82 or 183.06') : ok(n)
        }
        case 'int': {
            const n = normalizeInt(t)
            return n === null ? fail('Enter a whole number, for example 182') : ok(n)
        }
        case 'croreText': {
            const n = normalizeNumber(t)
            return n === null ? fail('Enter the amount in ₹ crore, for example 183.06') : ok(formatCroreText(n))
        }
        case 'bool': {
            if (/^(true|yes)$/i.test(t)) return ok(true)
            if (/^(false|no)$/i.test(t)) return ok(false)
            return fail('Choose Yes or No')
        }
        case 'date': {
            const d = normalizeDate(t)
            return isValidCalendarDate(d) ? ok(d) : fail('Enter a real date as YYYY-MM-DD')
        }
        case 'list':
            return ok(t.split(/\n+/).map(s => s.trim()).filter(Boolean))
        default:
            return fail('This field cannot be typed in here. Paste the JSON again instead, or ignore it.')
    }
}

/** A copy of the canonical data with one field set (all its places, e.g. start_date and details.start_date). */
export function applyFieldValue(canonical, id, value) {
    const field = FIELD_BY_ID[id]
    let next = canonical
    const stored = value === null ? (emptyValueFor(field.type) ?? null) : value
    for (const path of field.to) next = setByPathImmutable(next, path, stored)
    return next
}

/** Missing fields that still need a decision: not filled in yet and not ignored (required ones cannot be ignored). */
export function getUnresolved(items, canonical, ignoredIds = new Set()) {
    return items.filter(item => {
        if (!isFieldMissing(canonical, item.id)) return false
        return item.required || !ignoredIds.has(item.id)
    })
}
