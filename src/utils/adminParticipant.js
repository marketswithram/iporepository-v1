/**
<<<<<<< HEAD
 * adminParticipant.js
 * ====================
 * The optional "default admin" participant that an admin can include per IPO
 * (checkbox on /admin/ipos/:ipoId). It is stored as a normal ipo_participations
 * row flagged with is_admin_default = true, but both its investor name and its
 * account holder name are displayed as ADMIN_DISPLAY_NAME.
 */

export const ADMIN_DISPLAY_NAME = 'markets with ram'

/** Shown wherever allotment is chosen, next to the admin participant. */
export const ADMIN_PARTICIPANT_NOTE = `${ADMIN_DISPLAY_NAME} only takes part in the profit split. It is never allotted, so no selling price, charges or lots are asked for it.`

/**
 * True for the "Include admin as a participant" row. Accepts a raw participation row (is_admin_default) or one of
 * the settlement page's applicants (is_admin_default / isAdminDefault).
 * That participant is a PARTICIPANT ONLY: it shares in the profit like every other non-allotted participant and is
 * never allotted, in every IPO.
 */
export function isAdminParticipant(p) {
    return !!(p?.is_admin_default || p?.isAdminDefault)
}

/**
 * Resolve the investor / account holder display names of a participation row
 * returned by getIpoParticipants().
 *
 * @param {object} p - participation row (with joined `profiles` = account holder, `investor`)
 * @returns {{investorName: string, accountHolderName: string, isAdminDefault: boolean}}
 */
export function getParticipantDisplayNames(p) {
    if (p?.is_admin_default) {
        return {
            investorName: ADMIN_DISPLAY_NAME,
            accountHolderName: ADMIN_DISPLAY_NAME,
            isAdminDefault: true,
        }
    }
    const accountHolderName = p?.profiles?.full_name || '—'
    const investorName = p?.investor?.full_name || p?.profiles?.full_name || '—'
    return { investorName, accountHolderName, isAdminDefault: false }
}
=======
 * adminParticipant.js
 * ====================
 * The optional "default admin" participant that an admin can include per IPO
 * (checkbox on /admin/ipos/:ipoId). It is stored as a normal ipo_participations
 * row flagged with is_admin_default = true, but both its investor name and its
 * account holder name are displayed as ADMIN_DISPLAY_NAME.
 */

export const ADMIN_DISPLAY_NAME = 'markets with ram'

/**
 * Resolve the investor / account holder display names of a participation row
 * returned by getIpoParticipants().
 *
 * @param {object} p - participation row (with joined `profiles` = account holder, `investor`)
 * @returns {{investorName: string, accountHolderName: string, isAdminDefault: boolean}}
 */
export function getParticipantDisplayNames(p) {
  if (p?.is_admin_default) {
    return {
      investorName: ADMIN_DISPLAY_NAME,
      accountHolderName: ADMIN_DISPLAY_NAME,
      isAdminDefault: true,
    }
  }
  const accountHolderName = p?.profiles?.full_name || '—'
  const investorName = p?.investor?.full_name || p?.profiles?.full_name || '—'
  return { investorName, accountHolderName, isAdminDefault: false }
}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
