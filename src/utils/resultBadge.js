/**
 * resultBadge.js - the badge for a published result whose own application was NOT allotted.
 *
 * In the group, a member whose application missed allotment can still earn (or lose) through the
 * group's allotted applications, so "Rejected" was misleading. The badge says where the amount came from:
 *  - Incentive:    they only lent their account (account holder, or put in ₹0 and did not apply) and earned
 *  - Profit Shared: a positive share of the group's profit
 *  - Loss Shared:   a share of the group's loss
 *  - Not Allotted:  nothing gained or lost (money refunded)
 */
const BASE =
  'inline-flex items-center gap-1.5 rounded-full font-semibold border'

const STYLES = {
  INCENTIVE: {
    label: 'Incentive',
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
  },
  PROFIT_SHARED: {
    label: 'Profit Shared',
    pill: 'bg-teal-50 text-teal-700 border-teal-200',
    dot: 'bg-teal-500',
  },
  LOSS_SHARED: {
    label: 'Loss Shared',
    pill: 'bg-orange-50 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
  },
  NOT_ALLOTTED: {
    label: 'Not Allotted',
    pill: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
}

/** True when the person only lent their account for this application. */
function isHolderOnly(participation, result) {
  if (participation?.user_role === 'ACCOUNT_HOLDER') return true
  return (
    result?.applied === false &&
    Number(participation?.amount_contributed ?? 0) === 0
  )
}

export function hasNonAllotmentResult(result) {
  return (
    result?.result_status === 'NOT_ALLOTTED' ||
    Boolean(result?.refund_amount) ||
    result?.applied === false
  )
}

/** { key, label, pillClass, dotClass } for a not-allotted result, given the user's own profit for it. */
export function notAllottedBadge(participation, result, userProfit) {
  const profit = Number(userProfit ?? 0)
  let key = 'NOT_ALLOTTED'
  if (profit > 0)
    key = isHolderOnly(participation, result) ? 'INCENTIVE' : 'PROFIT_SHARED'
  else if (profit < 0) key = 'LOSS_SHARED'
  const s = STYLES[key]
  return {
    key,
    label: s.label,
    pillClass: `${BASE} ${s.pill}`,
    dotClass: s.dot,
  }
}
