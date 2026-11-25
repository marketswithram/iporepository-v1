/**
 * applicationEdit.js - the small rules behind the admin's "Edit application" popup
 * (/admin/ipos/:ipoId -> Edit). The database function admin_update_ipo_participation
 * (migration 016) enforces the same rules; these helpers only drive what the popup shows.
 *
 * An application has two people:
 *   applied from = the account / PAN used to apply   (ipo_participations.user_id)
 *   investor     = whose money and profit it is      (ipo_participations.investor_user_id)
 * Same person = INVESTOR (own account). Different people = ACCOUNT_HOLDER.
 */
import { formatCurrency } from './formatters.js'
import { normalizeNumber } from './ipoNormalizers.js'

/** INVESTOR when it is the same person in both places, otherwise ACCOUNT_HOLDER. */
export function deriveParticipationType(appliedFromId, investorId) {
    return appliedFromId && appliedFromId === investorId ? 'INVESTOR' : 'ACCOUNT_HOLDER'
}

export function typeLabel(type) {
    return type === 'INVESTOR' ? 'Investor (own account)' : 'Account holder (applied for another investor)'
}

/** "Ramprakash (@ram)" */
export function userLabel(user) {
    if (!user) return '—'
    const name = user.full_name || user.username || 'Unknown user'
    return user.username ? `${name} (@${user.username})` : name
}

const at = user => (user?.username ? `@${user.username}` : user?.full_name || 'this user')

/**
 * Same rule as the Apply page for an application number: 3 to 50 characters, letters / numbers / / _ - only.
 * Returns '' when fine, otherwise the message to show.
 */
export function validateApplicationNumber(value) {
    const v = String(value ?? '').trim()
    if (!v) return 'Application number is required'
    if (v.length < 3) return 'Min 3 characters'
    if (v.length > 50) return 'Max 50 characters'
    if (!/^[A-Za-z0-9/_-]+$/.test(v)) return 'Letters, numbers, /, _, - only'
    return ''
}

/** The amount typed by the admin as a number above zero, or null. Accepts "₹14,924". */
export function parseAmount(text) {
    const n = normalizeNumber(text)
    return n !== null && n > 0 ? n : null
}

/**
 * What the Application No. field should show after the applied-from person changes.
 * The application number is the applied-from person's PAN (as on the Apply page), unless the admin typed
 * a number themselves. Choosing the original person again brings the original number back.
 *   note: ''       nothing to say
 *         'pan'    filled from the person's profile PAN
 *         'no-pan' the person has no PAN on their profile: the old number is kept, but the admin must check it
 */
export function suggestApplicationNumber({ touched, current, original, originalHolderId, holder }) {
    if (touched || !holder) return { value: current, note: '' }
    if (holder.id === originalHolderId) return { value: original ?? '', note: '' }
    if (holder.pan_number) return { value: holder.pan_number, note: 'pan' }
    return { value: current, note: 'no-pan' }
}

/**
 * What an edit changes, for the "What will change" box. `before` / `after` are
 * { holder, investor, applicationNumber, amount } (holder / investor are user objects).
 * Each item: { key, label, from, to, effects: [sentence...] }.
 */
export function describeEditChanges(before, after) {
    const changes = []
    const typeBefore = deriveParticipationType(before.holder?.id, before.investor?.id)
    const typeAfter = deriveParticipationType(after.holder?.id, after.investor?.id)

    // A person sees an application in their portal when they are the applied-from person OR the investor
    // (migration 017). So every sentence below is about the NET result for that person.
    const same = (a, b) => !!a?.id && a.id === b?.id

    if (before.holder?.id !== after.holder?.id) {
        changes.push({
            key: 'holder',
            label: 'Applied from',
            from: userLabel(before.holder),
            to: userLabel(after.holder),
            effects: [
                same(before.holder, after.investor)
                    ? `${at(before.holder)} is no longer the account it is applied from, but they stay the investor: it stays in their portal and they still get the investor share when the IPO is settled.`
                    : `${at(before.holder)} will no longer have this application in their portal.`,
                same(after.holder, before.investor)
                    ? `${at(after.holder)} already has it as the investor. It will now be applied from their own account.`
                    : `${at(after.holder)} will see it in their IPO list, as if they had applied themselves.`,
            ],
        })
    }
    if (before.investor?.id !== after.investor?.id) {
        const alreadyHasIt = same(after.investor, before.holder) || same(after.investor, after.holder)
        changes.push({
            key: 'investor',
            label: 'Investor',
            from: userLabel(before.investor),
            to: userLabel(after.investor),
            effects: [
                same(before.investor, after.holder)
                    ? `${at(before.investor)} is no longer the investor, but it stays in their portal because it is applied from their account.`
                    : `${at(before.investor)} is no longer the investor on this application, so it disappears from their portal.`,
                `${at(after.investor)} becomes the investor and gets the investor profit share when the IPO is settled.${alreadyHasIt ? '' : ' It shows in their portal right away.'}`,
            ],
        })
    }
    if (typeBefore !== typeAfter) {
        changes.push({
            key: 'type',
            label: 'Type',
            from: typeLabel(typeBefore),
            to: typeLabel(typeAfter),
            effects: []
        })
    }
    if (String(before.applicationNumber ?? '').trim() !== String(after.applicationNumber ?? '').trim()) {
        changes.push({
            key: 'applicationNumber',
            label: 'Application No. / PAN',
            from: before.applicationNumber || '—',
            to: String(after.applicationNumber ?? '').trim() || '—',
            effects: [],
        })
    }
    const a = Number(before.amount)
    const b = Number(after.amount)
    if (!(Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < 0.005)) {
        changes.push({
            key: 'amount',
            label: 'Amount',
            from: Number.isFinite(a) && before.amount !== null && before.amount !== undefined ? formatCurrency(a, 2) : '—',
            to: Number.isFinite(b) ? formatCurrency(b, 2) : '—',
            effects: [],
        })
    }
    return changes
}

/** One sentence for the success banner. */
export function summarizeEdit(changes, person) {
    if (changes.length === 0) return `No changes were made to ${person}'s application.`
    return `Saved the changes to ${person}'s application: ` + changes.map(c => `${c.label} ${c.from} → ${c.to}`).join('; ') + '.'
}
