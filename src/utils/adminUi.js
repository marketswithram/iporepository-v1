// Shared class names for the admin screens (emerald theme).

/** Pill classes for an IPO status (OPEN, UPCOMING, CLOSED, PROCESSING, COMPLETED, DRAFT, CANCELLED). */
export function ipoStatusPill(status) {
  const map = {
    OPEN: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    UPCOMING: 'bg-blue-50 text-blue-700 border-blue-200/70',
    CLOSED: 'bg-amber-50 text-amber-700 border-amber-200/70',
    PROCESSING: 'bg-sky-50 text-sky-700 border-sky-200/70',
    COMPLETED: 'bg-purple-50 text-purple-700 border-purple-200/70',
    DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
    CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200/70',
  }
  return `inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${map[status] ?? map.DRAFT}`
}

export const ADMIN_CARD =
  'bg-white rounded-xl border border-slate-200/80 shadow-sm'
export const ADMIN_TH =
  'py-3 px-6 text-[11px] font-bold text-slate-400 uppercase tracking-wider'
export const ADMIN_BTN_PRIMARY =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed'
export const ADMIN_BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed'
export const ADMIN_INPUT =
  'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors disabled:bg-slate-50 disabled:text-slate-500'
