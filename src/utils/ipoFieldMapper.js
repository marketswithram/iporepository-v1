/**
 * ipoFieldMapper.js
 * Normalizes raw IPO JSON (ChatGPT / IPO Gyani / older exports) into the Canonical IPO Model that the
 * database function create_ipo_with_details stores and the IPO pages display.
 *
 * What is read from where is defined ONCE, in ipoSchema.js (every field lists its official JSON name and the
 * aliases that are also accepted). Modeling rules:
 *  1. Do not treat valid 0 as missing.
 *  2. Do not replace null with 0.
 *  3. Do not convert descriptive strings like "2m ago" into numbers.
 *  4. Do not treat false as missing.
 *  5. Preserve date-only values (YYYY-MM-DD).
 *  6. Keep the raw source (raw_json) for full fidelity.
 */
import { IPO_FIELDS, readField, isMissingValue, emptyValueFor } from './ipoSchema.js'
import { setByPath } from './ipoNormalizers.js'

// The helpers below used to live here; they are re-exported so existing imports keep working.
export { normalizeDate, normalizeNumber, normalizeString, normalizeArray } from './ipoNormalizers.js'

/**
 * Maps and normalizes raw IPO input into the Canonical IPO Model.
 */
export function mapRawIpoToCanonical(rawInput = {}) {
    const raw = typeof rawInput === 'object' && rawInput !== null && !Array.isArray(rawInput) ? rawInput : {}

    // 1. Read every field (first alias that holds a usable value wins)
    const values = {}
    for (const f of IPO_FIELDS) values[f.id] = readField(f, raw).value

    // 2. Fill gaps that can be worked out for sure (cut-off = upper price band, minimum investment = lot x price ...),
    //    then apply defaults. Order matters: a field may use one that was derived before it.
    for (const f of IPO_FIELDS) {
        if (f.derive && isMissingValue(f, values[f.id])) {
            const derived = f.derive(values, raw)
            if (derived !== undefined && derived !== null) values[f.id] = derived
        }
        if (isMissingValue(f, values[f.id]) && f.defaultValue !== undefined) values[f.id] = f.defaultValue
        // Lists and tables are always stored as [] / {} (never null): the database function and the pages rely on it
        if (isMissingValue(f, values[f.id]) && emptyValueFor(f.type) !== undefined) values[f.id] = emptyValueFor(f.type)
    }

    // 3. Build the canonical object
    const canonical = { status: 'DRAFT', details: {} } // always created as DRAFT-shaped; the create screen decides the status
    for (const f of IPO_FIELDS) {
        for (const path of f.to) setByPath(canonical, path, values[f.id])
    }

    // 4. Things that are not single fields
    setByPath(canonical, 'details.reservation_quota.raw', raw.reservation_quota ?? {})
    canonical.details.source = 'IPO Gyani'
    canonical.details.imported_at = new Date().toISOString()
    canonical.details.raw_json = raw

    return canonical
}


