/**
 * Rules for reverting (admin) and cancelling (user) an IPO application.
 *
 * The database enforces the same rules (supabase/migrations/015_revert_and_cancel_ipo_application.sql);
 * these helpers only decide what the buttons and messages show, so the two cannot drift apart silently.
 *
 *  - Admin can edit or revert while the IPO is OPEN, CLOSED or PROCESSING; never once it is COMPLETED
 *    (settlement published) or CANCELLED.
 *  - A user can cancel only their own application, and only while the IPO is OPEN.
 *  - After a revert / cancel the user applies again from their portal, which needs the IPO to be OPEN.
 */
import { getIpoStatusLabel } from './formatters.js'

/** Why the admin's Revert button is disabled, or '' when reverting is allowed. */
export function getRevertBlockReason(ipoStatus) {
    if (ipoStatus === 'COMPLETED') return 'Settlement is already published, so applications can no longer be edited or reverted.'
    if (ipoStatus === 'CANCELLED') return 'This IPO is cancelled, so applications can no longer be edited or reverted.'
    return ''
}

/**
 * Why the admin's Edit button is disabled, or '' when editing is allowed.
 * Editing follows the same rule as reverting (migration 016 enforces it): never once the IPO is Completed or Cancelled.
 */
export function getEditBlockReason(ipoStatus) {
    return getRevertBlockReason(ipoStatus)
}

/** Warning for the admin's confirm box when the user will not be able to re-apply yet, else ''. */
export function getReapplyWarning(ipoStatus) {
    if (ipoStatus === 'OPEN') return ''
    return `This IPO is ${getIpoStatusLabel(ipoStatus)}. The user can only apply again while it is Open, so set the status back to Open for them to re-apply.`
}

/** A user can cancel their own application only while the IPO is Open. */
export function canUserCancel(ipoStatus) {
    return ipoStatus === 'OPEN'
}


